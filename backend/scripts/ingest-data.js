#!/usr/bin/env node

/**
 * Data Ingestion Script
 * Imports GeoJSON data for Road Construction & Youth Arts departments
 */

const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const MONGO_URI = `mongodb://${process.env.MONGO_HOST || "localhost"}:${process.env.MONGO_PORT || "27017"}`;
const DB_NAME = process.env.MONGO_DB || "geodb";

// Data configuration
const DATA_CONFIG = {
  departments: [
    {
      id: 1,
      department: "Road Construction Department, Bihar",
      image_url: "../assets/images/rcd.png",
    },
    {
      id: 2,
      department: "Youth, Arts & Culture Department, Bihar",
      image_url: "../assets/images/yacd.png",
    },
  ],
  layers: [
    // Road Construction Department
    {
      id: 1,
      parent_id: 1,
      layer: "Road Construction",
      type: "layer",
    },
    {
      id: 2,
      parent_id: 1,
      layer: "BSRDCL Roads",
      type: "sub_layer",
      collection_name: "BSRDCL_Roads",
      layer_type: "line",
      asset_icon_colour: "#FF6B35",
      line_color: "#FF6B35",
      line_width: 3,
      data_file: "../../Road Construction Depatment/BSRDCL_Roads.geojson",
    },
    {
      id: 3,
      parent_id: 1,
      layer: "National Highway",
      type: "sub_layer",
      collection_name: "National_Highway",
      layer_type: "line",
      asset_icon_colour: "#4ECDC4",
      line_color: "#4ECDC4",
      line_width: 4,
      data_file: "../../Road Construction Depatment/National_Highway.geojson",
    },
    {
      id: 4,
      parent_id: 1,
      layer: "RCD Roads",
      type: "sub_layer",
      collection_name: "RcdRoads",
      layer_type: "line",
      asset_icon_colour: "#FFD93D",
      line_color: "#FFD93D",
      line_width: 2,
      data_file: "../../Road Construction Depatment/RcdRoads.geojson",
    },
    // Youth Arts & Culture
    {
      id: 5,
      parent_id: 2,
      layer: "Cultural Heritage",
      type: "layer",
    },
    {
      id: 6,
      parent_id: 5,
      layer: "Museums",
      type: "sub_layer",
      collection_name: "Museums",
      layer_type: "circle",
      asset_icon_colour: "#6C5CE7",
      circle_color: "#6C5CE7",
      data_file: "../../Youth Arts and Culture/Museums.geojson",
    },
    {
      id: 7,
      parent_id: 5,
      layer: "Archaeological Sites",
      type: "sub_layer",
      collection_name: "Archaeological_Sites",
      layer_type: "circle",
      asset_icon_colour: "#00B894",
      circle_color: "#00B894",
      data_file: "../../Youth Arts and Culture/Archaeological_Sites.geojson",
    },
    {
      id: 8,
      parent_id: 5,
      layer: "Cultural Sites",
      type: "sub_layer",
      collection_name: "Cultural_Sites",
      layer_type: "circle",
      asset_icon_colour: "#E84393",
      circle_color: "#E84393",
      data_file: "../../Youth Arts and Culture/Cultural_Sites.geojson",
    },
  ],
};

/**
 * Fix coordinates that have decimal point errors
 * Coordinates > 100 or < -100 are divided by 10
 */
function fixCoordinates(coords) {
  if (!Array.isArray(coords)) return coords;

  // Handle nested arrays (LineString, Polygon, etc.)
  if (Array.isArray(coords[0])) {
    return coords.map(fixCoordinates);
  }

  // Handle coordinate pair [lon, lat]
  const [lon, lat] = coords;

  // Check if coordinates are out of valid range
  // Valid range: lon [-180, 180], lat [-90, 90]
  // If > 100, likely decimal point error (e.g., 850 instead of 85.0)
  const fixedLon = Math.abs(lon) > 180 ? lon / 10 : lon;
  const fixedLat = Math.abs(lat) > 90 ? lat / 10 : lat;

  return [fixedLon, fixedLat];
}

async function main() {
  console.log("=".repeat(60));
  console.log("BIPARD GIS - Data Ingestion");
  console.log("=".repeat(60));

  const client = new MongoClient(MONGO_URI);

  try {
    // Connect to MongoDB
    console.log("\n[1/4] Connecting to MongoDB...");
    await client.connect();
    console.log(`✓ Connected to ${MONGO_URI}/${DB_NAME}`);

    const db = client.db(DB_NAME);

    // Clear existing data
    console.log("\n[2/4] Clearing existing data...");
    await db.collection("departments").deleteMany({});
    await db.collection("map_layers").deleteMany({});
    console.log("✓ Cleared departments and map_layers");

    // Import departments
    console.log("\n[3/4] Importing departments...");
    await db.collection("departments").insertMany(DATA_CONFIG.departments);
    console.log(`✓ Imported ${DATA_CONFIG.departments.length} departments`);

    // Import map_layers
    console.log("\n[4/4] Importing layers and GeoJSON data...");
    for (const layer of DATA_CONFIG.layers) {
      // Insert layer metadata
      await db.collection("map_layers").insertOne(layer);

      // If sub_layer with data file, import GeoJSON
      if (layer.type === "sub_layer" && layer.data_file) {
        const dataPath = path.resolve(__dirname, layer.data_file);

        if (fs.existsSync(dataPath)) {
          console.log(`  → Importing ${layer.collection_name}...`);

          const fileContent = fs.readFileSync(dataPath, "utf8");
          const geojson = JSON.parse(fileContent);

          // Clear existing collection
          await db.collection(layer.collection_name).deleteMany({});

          if (geojson.type === "FeatureCollection" && geojson.features) {
            // Fix coordinate precision if needed
            let fixedCount = 0;
            geojson.features.forEach(feature => {
              if (feature.geometry && feature.geometry.coordinates) {
                feature.geometry.coordinates = fixCoordinates(feature.geometry.coordinates);
                fixedCount++;
              }
            });

            // Import features
            await db.collection(layer.collection_name).insertMany(geojson.features);
            console.log(`    ✓ Imported ${geojson.features.length} features`);

            // Create geospatial index
            await db.collection(layer.collection_name).createIndex({
              geometry: "2dsphere",
            });
            console.log(`    ✓ Created 2dsphere index`);
          } else {
            console.log(`    ⚠ Invalid GeoJSON format`);
          }
        } else {
          console.log(`    ⚠ File not found: ${dataPath}`);
        }
      }
    }

    console.log("\n" + "=".repeat(60));
    console.log("✓ Data ingestion complete!");
    console.log("=".repeat(60));

    // Summary
    const deptCount = await db.collection("departments").countDocuments();
    const layerCount = await db.collection("map_layers").countDocuments();

    console.log("\nSummary:");
    console.log(`  • Departments: ${deptCount}`);
    console.log(`  • Layers: ${layerCount}`);

    const collections = await db.listCollections().toArray();
    const gisCollections = collections.filter(
      (c) =>
        !["departments", "map_layers", "system.indexes"].includes(c.name) &&
        !c.name.startsWith("system.")
    );

    console.log(`  • GIS Collections: ${gisCollections.length}`);
    gisCollections.forEach((c) => {
      console.log(`    - ${c.name}`);
    });

    console.log("\nNext steps:");
    console.log("  1. Start backend: npm start");
    console.log("  2. Test: curl http://localhost:5001/api/departments");
    console.log("  3. Generate MBTiles: npm run generate-tiles");

  } catch (error) {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

main();
