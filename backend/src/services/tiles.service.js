const path = require("path");
const MBTiles = require("@mapbox/mbtiles");
const tilebelt = require("@mapbox/tilebelt");
const turf = require("@turf/turf");
const zlib = require("zlib");
const mongoService = require("./mongo.service");

/**
 * Tiles Service
 * Handles MBTiles serving and tile filtering
 */
class TilesService {
  /**
   * Get tile from MBTiles file
   * @param {string} tileName - Name of the tile layer
   * @param {number} z - Zoom level
   * @param {number} x - Tile X coordinate
   * @param {number} y - Tile Y coordinate
   * @param {object} options - Optional filtering options
   * @returns {Promise<{tile: Buffer, headers: object}>}
   */
  async getTile(tileName, z, x, y, options = {}) {
    const { region, regionCode } = options;
    const filePath = path.join(__dirname, "..", "tiles", `${tileName}.mbtiles`);

    console.log(`Processing tile request: ${tileName} (${x}, ${y}, ${z})`);

    // If region filtering is requested, fetch boundary polygon
    let polygonData = null;
    if (region && regionCode) {
      polygonData = await this.getBoundaryPolygon(region, regionCode);
    }

    // Open MBTiles and get tile
    return new Promise((resolve, reject) => {
      new MBTiles(filePath, (err, mbtiles) => {
        if (err) {
          console.error("Error opening MBTiles:", err);
          return reject(new Error("Error opening mbtiles database"));
        }

        // If no polygon filter, return regular tile
        if (!polygonData) {
          return this._getTileFromMBTiles(mbtiles, z, x, y, resolve, reject);
        }

        // Apply polygon filtering
        this._getFilteredTile(mbtiles, z, x, y, polygonData, resolve, reject);
      });
    });
  }

  /**
   * Get boundary polygon from MongoDB
   */
  async getBoundaryPolygon(region, regionCode) {
    try {
      console.log(`Fetching polygon for region: ${region}, code: ${regionCode}`);

      // Map region to collection and query field
      const boundaryConfig = this._getBoundaryConfig(region);
      if (!boundaryConfig) {
        throw new Error(`Unknown region: ${region}`);
      }

      const { collectionName, queryField } = boundaryConfig;

      // Query MongoDB
      const query = {};
      query[queryField] = regionCode;

      const document = await mongoService.findOne(collectionName, query);

      if (!document) {
        console.log(`No document found for ${region} with ${queryField}=${regionCode}`);
        return null;
      }

      // Extract polygon geometry from document
      const polygonData = this._extractPolygonFromDocument(document);

      if (!polygonData) {
        console.log(`No geometry data found in document`);
        return null;
      }

      console.log(`Found polygon data for ${region}`);
      return polygonData;
    } catch (error) {
      console.error("Error fetching polygon data:", error);
      return null;
    }
  }

  /**
   * Get boundary configuration for region
   */
  _getBoundaryConfig(region) {
    const configs = {
      ASSEMBLY_BOUNDARY: {
        collectionName: "ASSEMBLY_BOUNDARY",
        queryField: "properties.CONST_NAME",
      },
      BLOCK_BOUNDARY: {
        collectionName: "BLOCK_BOUNDARY",
        queryField: "properties.BLK_NAME",
      },
      DIST_CENSUS: {
        collectionName: "Dist_Census",
        queryField: "properties.DISTRICT",
      },
      COMMISSIONARY: {
        collectionName: "Commissionary",
        queryField: "properties.Division",
      },
      PANCHAYAT_BOUNDARY: {
        collectionName: "PANCHAYAT_BOUNDARY",
        queryField: "properties.GP_NAME",
      },
      SUB_DIVISION_BOUNDARY: {
        collectionName: "SUB_DIVISION_BOUNDARY",
        queryField: "properties.S_DIV_NAME",
      },
      VILLAGE_BOUNDARY: {
        collectionName: "VILLAGE_BOUNDARY",
        queryField: "properties.Vill_Name",
      },
    };

    return configs[region.toUpperCase()];
  }

  /**
   * Extract polygon geometry from MongoDB document
   */
  _extractPolygonFromDocument(document) {
    // Standard GeoJSON Feature
    if (document.type === "Feature" && document.geometry) {
      return document.geometry;
    }

    // Direct coordinates
    if (document.coordinates) {
      return {
        type: "Polygon",
        coordinates: Array.isArray(document.coordinates[0])
          ? document.coordinates
          : [document.coordinates],
      };
    }

    // Check for geometry property
    if (document.geometry && document.geometry.coordinates) {
      return document.geometry;
    }

    // Search for coordinates in any property
    for (const key in document) {
      if (document[key] && document[key].coordinates && Array.isArray(document[key].coordinates)) {
        return {
          type: "Polygon",
          coordinates: document[key].coordinates,
        };
      }

      // Check for nested array structures
      if (Array.isArray(document[key])) {
        for (let i = 0; i < document[key].length; i++) {
          if (Array.isArray(document[key][i]) && document[key][i].length > 0) {
            // Check if this looks like coordinate pairs
            if (
              document[key][i].length > 1 &&
              typeof document[key][i][0] === "number" &&
              typeof document[key][i][1] === "number"
            ) {
              return {
                type: "Polygon",
                coordinates: [document[key]],
              };
            }

            // Check if it's an array of coordinate arrays
            if (Array.isArray(document[key][i][0]) && document[key][i][0].length === 2) {
              return {
                type: "Polygon",
                coordinates: document[key],
              };
            }
          }
        }
      }
    }

    return null;
  }

  /**
   * Get tile from MBTiles without filtering
   */
  _getTileFromMBTiles(mbtiles, z, x, y, resolve, reject) {
    mbtiles.getTile(z, x, y, (err, tile, headers) => {
      if (err) {
        console.error("Error getting tile:", err);
        if (err.message && err.message.includes("Tile does not exist")) {
          // Return empty tile
          return resolve({
            tile: this._createEmptyTile(),
            headers: this._getDefaultHeaders(),
          });
        }
        return reject(new Error("Tile rendering error"));
      }

      resolve({ tile, headers: { ...this._getDefaultHeaders(), ...headers } });
    });
  }

  /**
   * Get tile with polygon filtering
   */
  _getFilteredTile(mbtiles, z, x, y, polygonData, resolve, reject) {
    const polygon = this._normalizePolygonFormat(polygonData);

    mbtiles.getInfo((err, info) => {
      if (err) {
        console.error("Error getting mbtiles info:", err);
        return reject(new Error("Error getting mbtiles info"));
      }

      if (z < info.minzoom || z > info.maxzoom) {
        return reject(new Error(`Zoom level ${z} out of bounds`));
      }

      try {
        // Check if tile intersects with polygon
        const tileExtent = tilebelt.tileToBBOX([x, y, z]);
        const polygonBbox = turf.bbox(polygon);

        const tileBboxPolygon = turf.bboxPolygon(tileExtent);
        const polygonBboxPolygon = turf.bboxPolygon(polygonBbox);

        const tilesIntersect = turf.booleanIntersects(
          tileBboxPolygon,
          polygonBboxPolygon
        );

        if (!tilesIntersect) {
          console.log(`Tile ${x}, ${y}, ${z} does not intersect - returning empty`);
          return resolve({
            tile: this._createEmptyTile(),
            headers: this._getDefaultHeaders(),
          });
        }

        console.log(`Tile ${x}, ${y}, ${z} intersects - fetching data`);

        // Get the tile data
        mbtiles.getTile(z, x, y, (err, tile, headers) => {
          if (err) {
            if (err.message && err.message.includes("Tile does not exist")) {
              return resolve({
                tile: this._createEmptyTile(),
                headers: this._getDefaultHeaders(),
              });
            }
            return reject(new Error("Tile rendering error"));
          }

          resolve({ tile, headers: { ...this._getDefaultHeaders(), ...headers } });
        });
      } catch (err) {
        console.error("Error in polygon intersection check:", err);
        // Fall back to regular tile
        this._getTileFromMBTiles(mbtiles, z, x, y, resolve, reject);
      }
    });
  }

  /**
   * Normalize polygon format to valid GeoJSON
   */
  _normalizePolygonFormat(polygon) {
    if (
      polygon &&
      polygon.type === "Polygon" &&
      Array.isArray(polygon.coordinates)
    ) {
      // Handle flat array of coordinates
      if (
        polygon.coordinates.length > 0 &&
        !Array.isArray(polygon.coordinates[0]) &&
        typeof polygon.coordinates[0] === "number"
      ) {
        const reshapedCoords = [];
        for (let i = 0; i < polygon.coordinates.length; i += 2) {
          if (i + 1 < polygon.coordinates.length) {
            reshapedCoords.push([
              polygon.coordinates[i],
              polygon.coordinates[i + 1],
            ]);
          }
        }

        // Close the polygon if needed
        if (reshapedCoords.length > 0) {
          const firstPoint = reshapedCoords[0];
          const lastPoint = reshapedCoords[reshapedCoords.length - 1];

          if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
            reshapedCoords.push([...firstPoint]);
          }
        }

        return {
          type: "Polygon",
          coordinates: [reshapedCoords],
        };
      }

      // Handle array of [lon, lat] points not nested correctly
      if (
        polygon.coordinates.length > 0 &&
        Array.isArray(polygon.coordinates[0]) &&
        polygon.coordinates[0].length === 2 &&
        !Array.isArray(polygon.coordinates[0][0])
      ) {
        const coords = [...polygon.coordinates];
        const firstPoint = coords[0];
        const lastPoint = coords[coords.length - 1];

        if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
          coords.push([...firstPoint]);
        }

        return {
          type: "Polygon",
          coordinates: [coords],
        };
      }
    }

    // Already in correct format
    return polygon;
  }

  /**
   * Create empty vector tile
   */
  _createEmptyTile() {
    try {
      // Pre-made empty gzip'd protobuf tile
      return Buffer.from([
        0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x13, 0x63, 0x60,
        0x60, 0x60, 0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0x03, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      ]);
    } catch (error) {
      console.error("Error creating empty tile:", error);
      return zlib.gzipSync(Buffer.from([]));
    }
  }

  /**
   * Get default headers for tile response
   */
  _getDefaultHeaders() {
    return {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "Origin, X-Requested-With, Content-Type, Accept",
      "Content-Type": "application/x-protobuf",
      "Content-Encoding": "gzip",
    };
  }
}

module.exports = new TilesService();
