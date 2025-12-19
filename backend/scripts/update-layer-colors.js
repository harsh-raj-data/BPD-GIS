#!/usr/bin/env node

/**
 * Update Layer Colors Script
 * Assigns distinct colors to each layer for better visualization
 */

const { MongoClient } = require("mongodb");
require("dotenv").config();

const MONGO_URI = `mongodb://${process.env.MONGO_HOST || "localhost"}:${process.env.MONGO_PORT || "27017"}`;
const DB_NAME = process.env.MONGO_DB || "GIS";

// Distinct color palette for different layers
const LAYER_COLORS = {
  // Road Construction Department
  "BSRDCL_Roads": "#FF6B35",        // Orange-Red
  "National_Highway": "#4ECDC4",    // Turquoise
  "RcdRoads": "#FFD93D",            // Yellow

  // Youth Arts & Culture Department
  "Museums": "#6C5CE7",             // Purple
  "Archaeological_Sites": "#00B894", // Green
  "Cultural_Sites": "#E84393",      // Pink
};

// Line width for different layer types
const LAYER_WIDTHS = {
  "BSRDCL_Roads": 3,
  "National_Highway": 4,
  "RcdRoads": 2,
};

async function updateLayerColors() {
  console.log("=".repeat(60));
  console.log("Updating Layer Colors");
  console.log("=".repeat(60));

  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log(`\n✓ Connected to ${MONGO_URI}/${DB_NAME}`);

    const db = client.db(DB_NAME);

    // Update map_layers collection with colors
    console.log("\n[1/2] Updating map_layers with distinct colors...");

    for (const [collectionName, color] of Object.entries(LAYER_COLORS)) {
      const result = await db.collection("map_layers").updateOne(
        { collection_name: collectionName },
        {
          $set: {
            asset_icon_colour: color,
            line_color: color,
            fill_color: color,
            circle_color: color,
            line_width: LAYER_WIDTHS[collectionName] || 2,
          },
        }
      );

      if (result.matchedCount > 0) {
        console.log(`  ✓ Updated ${collectionName} with color ${color}`);
      }
    }

    console.log("\n[2/2] Verifying updates...");
    const layers = await db.collection("map_layers")
      .find({ type: "sub_layer" })
      .toArray();

    console.log("\nLayer Colors:");
    layers.forEach(layer => {
      console.log(`  • ${layer.layer}: ${layer.asset_icon_colour || "No color set"}`);
    });

    console.log("\n" + "=".repeat(60));
    console.log("✓ Layer colors updated successfully!");
    console.log("=".repeat(60));

  } catch (error) {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

updateLayerColors();
