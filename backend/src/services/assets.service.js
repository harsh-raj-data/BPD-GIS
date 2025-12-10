const mongoService = require("./mongo.service");
const turf = require("@turf/turf");

/**
 * Assets Service
 * Handles asset-related queries and reviews
 */
class AssetsService {
  /**
   * Add asset review
   */
  async addAssetReview(data) {
    try {
      const reviewDocument = {
        ...data,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await mongoService.insertOne("asset_reviews", reviewDocument);

      return {
        message: "Review added successfully",
        reviewId: result.insertedId,
      };
    } catch (error) {
      console.error("Error in addAssetReview:", error);
      throw error;
    }
  }

  /**
   * Fetch asset reviews with filters
   */
  async fetchAssetReviews(filters) {
    try {
      const query = {};

      if (filters.lat) query.lat = filters.lat;
      if (filters.long) query.long = filters.long;
      if (filters.asset_id) query.asset_id = filters.asset_id;
      if (filters.attribute_id) query.attribute_id = filters.attribute_id;
      if (filters.attribute_name) query.attribute_name = filters.attribute_name;

      const reviews = await mongoService.genericQuery("asset_reviews", query);
      return reviews;
    } catch (error) {
      console.error("Error in fetchAssetReviews:", error);
      throw error;
    }
  }

  /**
   * Add new asset
   */
  async addNewAsset(data) {
    try {
      const assetDocument = {
        ...data,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = await mongoService.insertOne("new_assets", assetDocument);

      return {
        message: "New asset added successfully",
        assetId: result.insertedId,
      };
    } catch (error) {
      console.error("Error in addNewAsset:", error);
      throw error;
    }
  }

  /**
   * Fetch asset count by region
   */
  async fetchAssetCount(filters) {
    try {
      const collectionName = `${filters.regionType}_asset_count`;
      const query = {
        regionCode: filters.regionCode,
      };

      const results = await mongoService.genericQuery(collectionName, query);
      return results;
    } catch (error) {
      console.error("Error in fetchAssetCount:", error);
      throw error;
    }
  }

  /**
   * Find assets near a polyline
   * @param {Array} polylineCoordinates - Array of [lon, lat] coordinates
   * @param {number} bufferDistanceKm - Buffer distance in kilometers
   * @returns {Promise<Object>}
   */
  async findAssetsNearPolyline(polylineCoordinates, bufferDistanceKm = 4) {
    try {
      // Collection names to search
      const COLLECTIONS = [
        "JKT_Hostal",
        "BRICK_KILNS",
        "Hospital_Bihar",
        "AGANWADI_Apr",
        "OBC_Girl_School",
        "INDUSTRIAL_AREA_POINT",
        "Fuel_Station",
        "OBC_Hostal",
        "Fire_Office",
        "Community_Kitchen",
        "Shelter_Home",
        "Hostal",
        "Panchayat_HQ",
        "PSS_LOCATION",
        "PSS_LOCATION_",
        "RAILWAY_STATION",
        "Shealter",
        "Banks",
        "Bihar_Airport",
      ];

      // Create polyline and buffer
      const polyline = turf.lineString(polylineCoordinates);
      const buffered = turf.buffer(polyline, bufferDistanceKm, { units: "kilometers" });

      const results = {};
      const db = await mongoService.getDatabase();

      // Search each collection
      for (const collectionName of COLLECTIONS) {
        try {
          const collection = db.collection(collectionName);

          // Query features within bounding box of buffer
          const bbox = turf.bbox(buffered);
          const [minLon, minLat, maxLon, maxLat] = bbox;

          const query = {
            "geometry.coordinates": {
              $geoWithin: {
                $box: [
                  [minLon, minLat],
                  [maxLon, maxLat],
                ],
              },
            },
          };

          const assets = await collection.find(query).toArray();

          // Filter assets that are actually within buffer
          const assetsWithinBuffer = assets.filter((asset) => {
            if (asset.geometry && asset.geometry.coordinates) {
              const point = turf.point(asset.geometry.coordinates);
              return turf.booleanPointInPolygon(point, buffered);
            }
            return false;
          });

          if (assetsWithinBuffer.length > 0) {
            results[collectionName] = {
              count: assetsWithinBuffer.length,
              assets: assetsWithinBuffer,
            };
          }
        } catch (err) {
          console.log(`Collection ${collectionName} not found or error: ${err.message}`);
          // Continue with next collection
        }
      }

      return {
        totalCollections: Object.keys(results).length,
        bufferDistanceKm,
        results,
      };
    } catch (error) {
      console.error("Error in findAssetsNearPolyline:", error);
      throw error;
    }
  }
}

module.exports = new AssetsService();
