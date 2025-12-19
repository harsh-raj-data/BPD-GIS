/**
 * Generate MBTiles for AGANWADI data from MongoDB
 *
 * This script:
 * 1. Fetches AGANWADI data from MongoDB
 * 2. Converts it to GeoJSON FeatureCollection
 * 3. Generates vector tiles using geojson-vt
 * 4. Saves to MBTiles format
 */

const { MongoClient } = require("mongodb");
const Database = require("better-sqlite3");
const geojsonvt = require("geojson-vt").default || require("geojson-vt");
const vtpbf = require("vt-pbf");
const zlib = require("zlib");
const path = require("path");
const fs = require("fs");

// Configuration
const MONGO_URI = "mongodb://localhost:27017";
const DB_NAME = "GIS";
const COLLECTION_NAME = "AGANWADI_Apr";
const OUTPUT_PATH = path.join(__dirname, "..", "src", "tiles", "AGANWADI_Apr.mbtiles");

// Tile generation settings
const MIN_ZOOM = 0;
const MAX_ZOOM = 14;
const LAYER_NAME = "AGANWADI_Apr";

async function main() {
  console.log("=".repeat(60));
  console.log("  AGANWADI MBTiles Generator");
  console.log("=".repeat(60));

  // Connect to MongoDB
  console.log("\n[1/5] Connecting to MongoDB...");
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  const collection = db.collection(COLLECTION_NAME);

  // Fetch data from MongoDB
  console.log("[2/5] Fetching AGANWADI data from MongoDB...");
  const documents = await collection.find({}).toArray();
  console.log(`     Found ${documents.length} documents`);

  if (documents.length === 0) {
    console.error("No documents found in collection!");
    await client.close();
    return;
  }

  // Convert to GeoJSON FeatureCollection
  console.log("[3/5] Converting to GeoJSON FeatureCollection...");
  const features = documents.map((doc) => {
    // Extract properties (exclude internal fields)
    const properties = { ...doc.properties };

    // Add additional fields that might be useful
    if (doc.layerId) properties.layerId = doc.layerId;
    if (doc.fileName) properties.fileName = doc.fileName;

    return {
      type: "Feature",
      properties: properties,
      geometry: doc.geometry,
    };
  }).filter(f => f.geometry && f.geometry.coordinates);

  const geojson = {
    type: "FeatureCollection",
    features: features,
  };

  console.log(`     Valid features: ${features.length}`);

  // Calculate bounds (filter invalid coordinates like 0,0)
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  features.forEach((f) => {
    if (f.geometry.type === "Point") {
      const [lng, lat] = f.geometry.coordinates;
      // Filter out invalid coordinates (must be in Bihar region: roughly 83-88 lng, 24-27 lat)
      if (lng > 80 && lng < 92 && lat > 20 && lat < 32) {
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
    }
  });

  const bounds = [minLng, minLat, maxLng, maxLat];
  const center = [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
  console.log(`     Bounds: [${bounds.map(b => b.toFixed(4)).join(", ")}]`);
  console.log(`     Center: [${center.map(c => c.toFixed(4)).join(", ")}]`);

  // Generate vector tile index
  console.log("[4/5] Generating vector tiles...");
  const tileIndex = geojsonvt(geojson, {
    maxZoom: MAX_ZOOM,
    tolerance: 3,
    extent: 4096,
    buffer: 64,
    indexMaxZoom: MAX_ZOOM,
    indexMaxPoints: 100000,
  });

  // Delete existing mbtiles file if exists
  if (fs.existsSync(OUTPUT_PATH)) {
    fs.unlinkSync(OUTPUT_PATH);
    console.log("     Deleted existing MBTiles file");
  }

  // Create MBTiles database
  console.log("[5/5] Creating MBTiles file...");
  const sqliteDb = new Database(OUTPUT_PATH);

  // Create tables
  sqliteDb.exec(`
    CREATE TABLE metadata (name TEXT, value TEXT);
    CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB);
    CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row);
  `);

  // Insert metadata
  const metadata = {
    name: "AGANWADI_Apr",
    format: "pbf",
    bounds: bounds.join(","),
    center: `${center[0]},${center[1]},7`,
    minzoom: String(MIN_ZOOM),
    maxzoom: String(MAX_ZOOM),
    type: "overlay",
    description: "Anganwadi Centers in Bihar",
    version: "1.0.0",
    json: JSON.stringify({
      vector_layers: [{
        id: LAYER_NAME,
        description: "Anganwadi Centers",
        minzoom: MIN_ZOOM,
        maxzoom: MAX_ZOOM,
        fields: {
          District: "String",
          Project: "String",
          Sector: "String",
          Panchayat: "String",
          Aanganwadi: "String",
          UniqueCode: "Number",
          Within_1KM: "String",
          Remarks: "String"
        }
      }]
    })
  };

  const insertMeta = sqliteDb.prepare("INSERT INTO metadata (name, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(metadata)) {
    insertMeta.run(key, value);
  }

  // Generate and insert tiles
  const insertTile = sqliteDb.prepare(
    "INSERT OR REPLACE INTO tiles (zoom_level, tile_column, tile_row, tile_data) VALUES (?, ?, ?, ?)"
  );

  let tileCount = 0;
  const insertMany = sqliteDb.transaction((tiles) => {
    for (const tile of tiles) {
      insertTile.run(tile.z, tile.x, tile.y, tile.data);
    }
  });

  // Process tiles in batches for each zoom level
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const tiles = [];
    const numTiles = Math.pow(2, z);

    // Calculate tile range based on bounds
    const minTileX = Math.max(0, Math.floor((bounds[0] + 180) / 360 * numTiles));
    const maxTileX = Math.min(numTiles - 1, Math.floor((bounds[2] + 180) / 360 * numTiles));

    const latRad1 = bounds[1] * Math.PI / 180;
    const latRad2 = bounds[3] * Math.PI / 180;
    const minTileY = Math.max(0, Math.floor((1 - Math.log(Math.tan(latRad2) + 1 / Math.cos(latRad2)) / Math.PI) / 2 * numTiles));
    const maxTileY = Math.min(numTiles - 1, Math.floor((1 - Math.log(Math.tan(latRad1) + 1 / Math.cos(latRad1)) / Math.PI) / 2 * numTiles));

    for (let x = minTileX; x <= maxTileX; x++) {
      for (let y = minTileY; y <= maxTileY; y++) {
        const tile = tileIndex.getTile(z, x, y);
        if (tile && tile.features && tile.features.length > 0) {
          // Convert to PBF
          const pbf = vtpbf.fromGeojsonVt({ [LAYER_NAME]: tile }, { version: 2 });
          const gzipped = zlib.gzipSync(Buffer.from(pbf));

          // MBTiles uses TMS scheme (y is flipped)
          const tmsY = (1 << z) - 1 - y;
          tiles.push({ z, x, y: tmsY, data: gzipped });
        }
      }
    }

    if (tiles.length > 0) {
      insertMany(tiles);
      tileCount += tiles.length;
    }

    process.stdout.write(`     Zoom ${z}: ${tiles.length} tiles\r`);
  }

  console.log(`\n     Total tiles generated: ${tileCount}`);

  // Close connections
  sqliteDb.close();
  await client.close();

  console.log("\n" + "=".repeat(60));
  console.log(`  SUCCESS! MBTiles saved to:`);
  console.log(`  ${OUTPUT_PATH}`);
  console.log("=".repeat(60));
}

main().catch(console.error);
