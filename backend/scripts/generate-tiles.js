#!/usr/bin/env node

/**
 * MBTiles Generation Script
 * Exports MongoDB collections to GeoJSON and generates MBTiles using tippecanoe
 */

const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const { promisify } = require("util");
require("dotenv").config();

const execAsync = promisify(exec);

const MONGO_URI = `mongodb://${process.env.MONGO_HOST || "localhost"}:${process.env.MONGO_PORT || "27017"}`;
const DB_NAME = process.env.MONGO_DB || "geodb";
const TILES_DIR = path.join(__dirname, "..", "src", "tiles");
const TEMP_DIR = path.join(__dirname, "..", "temp");

// Layers to generate tiles for
const LAYERS = [
  {
    collection_name: "BSRDCL_Roads",
    layer_name: "BSRDCL_Roads",
    layer_type: "line",
  },
  {
    collection_name: "National_Highway",
    layer_name: "National_Highway",
    layer_type: "line",
  },
  {
    collection_name: "RcdRoads",
    layer_name: "RcdRoads",
    layer_type: "line",
  },
  {
    collection_name: "Museums",
    layer_name: "Museums",
    layer_type: "circle",
  },
  {
    collection_name: "Archaeological_Sites",
    layer_name: "Archaeological_Sites",
    layer_type: "circle",
  },
  {
    collection_name: "Cultural_Sites",
    layer_name: "Cultural_Sites",
    layer_type: "circle",
  },
];

/**
 * Export MongoDB collection to GeoJSON file
 */
async function exportToGeoJSON(db, collectionName, outputPath) {
  console.log(`  → Exporting ${collectionName} to GeoJSON...`);

  const collection = db.collection(collectionName);
  const features = await collection.find({}).toArray();

  if (features.length === 0) {
    console.log(`    ⚠ No features found in ${collectionName}`);
    return null;
  }

  const geojson = {
    type: "FeatureCollection",
    features: features,
  };

  fs.writeFileSync(outputPath, JSON.stringify(geojson, null, 2));
  console.log(`    ✓ Exported ${features.length} features`);

  return features.length;
}

/**
 * Generate MBTiles using tippecanoe
 */
async function generateMBTiles(geojsonPath, mbtilesPath, layerName, layerType) {
  console.log(`  → Generating MBTiles for ${layerName}...`);

  // Tippecanoe options based on layer type
  const baseOptions = [
    `-o "${mbtilesPath}"`,
    `-l ${layerName}`,
    `-Z 0`,  // Minimum zoom
    `-z 14`, // Maximum zoom
    `--force`, // Overwrite existing tiles
    `--drop-densest-as-needed`,
    `--extend-zooms-if-still-dropping`,
  ];

  if (layerType === "line") {
    baseOptions.push(`--simplification=10`);
    baseOptions.push(`--minimum-zoom=5`); // Changed to 5 for visibility at state level
  } else if (layerType === "circle") {
    baseOptions.push(`--no-feature-limit`);
    baseOptions.push(`--no-tile-size-limit`);
  }

  const command = `tippecanoe ${baseOptions.join(" ")} "${geojsonPath}"`;

  try {
    const { stdout, stderr } = await execAsync(command, {
      maxBuffer: 50 * 1024 * 1024, // 50MB buffer
    });

    if (stderr && !stderr.includes("tiles written")) {
      console.log(`    ⚠ Warning: ${stderr.trim()}`);
    }

    console.log(`    ✓ Generated ${mbtilesPath}`);
    return true;
  } catch (error) {
    console.error(`    ❌ Error generating tiles: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log("=".repeat(60));
  console.log("BIPARD GIS - MBTiles Generation");
  console.log("=".repeat(60));

  // Create directories
  if (!fs.existsSync(TILES_DIR)) {
    fs.mkdirSync(TILES_DIR, { recursive: true });
  }
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }

  const client = new MongoClient(MONGO_URI);

  try {
    // Connect to MongoDB
    console.log("\n[1/3] Connecting to MongoDB...");
    await client.connect();
    console.log(`✓ Connected to ${MONGO_URI}/${DB_NAME}`);

    const db = client.db(DB_NAME);

    // Generate tiles for each layer
    console.log("\n[2/3] Exporting collections to GeoJSON...");
    const exportResults = [];

    for (const layer of LAYERS) {
      const geojsonPath = path.join(TEMP_DIR, `${layer.collection_name}.geojson`);
      const count = await exportToGeoJSON(db, layer.collection_name, geojsonPath);

      if (count) {
        exportResults.push({
          ...layer,
          geojsonPath,
          count,
        });
      }
    }

    // Generate MBTiles
    console.log("\n[3/3] Generating MBTiles with tippecanoe...");
    let successCount = 0;

    for (const layer of exportResults) {
      const mbtilesPath = path.join(TILES_DIR, `${layer.layer_name}.mbtiles`);

      const success = await generateMBTiles(
        layer.geojsonPath,
        mbtilesPath,
        layer.layer_name,
        layer.layer_type
      );

      if (success) successCount++;
    }

    // Cleanup temp files
    console.log("\n[Cleanup] Removing temporary GeoJSON files...");
    for (const layer of exportResults) {
      if (fs.existsSync(layer.geojsonPath)) {
        fs.unlinkSync(layer.geojsonPath);
      }
    }
    console.log("✓ Cleanup complete");

    console.log("\n" + "=".repeat(60));
    console.log("✓ Tile generation complete!");
    console.log("=".repeat(60));

    console.log("\nSummary:");
    console.log(`  • Collections processed: ${exportResults.length}`);
    console.log(`  • MBTiles generated: ${successCount}`);
    console.log(`  • Output directory: ${TILES_DIR}`);

    console.log("\nGenerated tiles:");
    exportResults.forEach((layer) => {
      const mbtilesPath = path.join(TILES_DIR, `${layer.layer_name}.mbtiles`);
      if (fs.existsSync(mbtilesPath)) {
        const stats = fs.statSync(mbtilesPath);
        const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
        console.log(`  • ${layer.layer_name}.mbtiles - ${sizeMB} MB (${layer.count} features)`);
      }
    });

    console.log("\nNext steps:");
    console.log("  1. Start backend: npm start");
    console.log("  2. Test tiles: curl http://localhost:5001/api/gis/Museums/10/512/384.pbf");

  } catch (error) {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

main();
