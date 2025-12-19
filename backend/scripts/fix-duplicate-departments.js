#!/usr/bin/env node

/**
 * Fix Duplicate Departments Script
 * Removes duplicate department and layer entries
 */

const { MongoClient } = require("mongodb");
require("dotenv").config();

const MONGO_URI = `mongodb://${process.env.MONGO_HOST || "localhost"}:${process.env.MONGO_PORT || "27017"}`;
const DB_NAME = process.env.MONGO_DB || "GIS";

async function removeDuplicates() {
  console.log("=".repeat(60));
  console.log("Removing Duplicate Departments");
  console.log("=".repeat(60));

  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    console.log(`\n✓ Connected to ${MONGO_URI}/${DB_NAME}`);

    const db = client.db(DB_NAME);

    // Check current departments
    console.log("\n[1/3] Checking current departments...");
    const allDepts = await db.collection("departments").find({}).toArray();
    console.log(`Found ${allDepts.length} department entries`);

    // Group by department name to find duplicates
    const deptMap = new Map();
    allDepts.forEach((dept) => {
      if (!deptMap.has(dept.department)) {
        deptMap.set(dept.department, []);
      }
      deptMap.get(dept.department).push(dept);
    });

    // Find and remove duplicates
    console.log("\n[2/3] Removing duplicates...");
    let removedCount = 0;

    for (const [deptName, depts] of deptMap.entries()) {
      if (depts.length > 1) {
        console.log(`  → Found ${depts.length} duplicates of "${deptName}"`);

        // Keep the first one, remove the rest
        const idsToRemove = depts.slice(1).map((d) => d._id);

        await db.collection("departments").deleteMany({
          _id: { $in: idsToRemove },
        });

        removedCount += idsToRemove.length;
        console.log(`    ✓ Removed ${idsToRemove.length} duplicates`);
      }
    }

    // Check map_layers for duplicates
    console.log("\n[3/3] Checking map_layers...");
    const allLayers = await db.collection("map_layers").find({}).toArray();
    console.log(`Found ${allLayers.length} layer entries`);

    const layerMap = new Map();
    allLayers.forEach((layer) => {
      const key = `${layer.layer}-${layer.type}-${layer.parent_id}`;
      if (!layerMap.has(key)) {
        layerMap.set(key, []);
      }
      layerMap.get(key).push(layer);
    });

    let layersRemovedCount = 0;
    for (const [layerKey, layers] of layerMap.entries()) {
      if (layers.length > 1) {
        console.log(`  → Found ${layers.length} duplicates of layer`);

        const idsToRemove = layers.slice(1).map((l) => l._id);

        await db.collection("map_layers").deleteMany({
          _id: { $in: idsToRemove },
        });

        layersRemovedCount += idsToRemove.length;
      }
    }

    console.log("\n" + "=".repeat(60));
    console.log("✓ Cleanup complete!");
    console.log("=".repeat(60));
    console.log(`\nRemoved:`);
    console.log(`  • Duplicate departments: ${removedCount}`);
    console.log(`  • Duplicate layers: ${layersRemovedCount}`);

    // Final count
    const finalDeptCount = await db.collection("departments").countDocuments();
    const finalLayerCount = await db.collection("map_layers").countDocuments();

    console.log(`\nFinal counts:`);
    console.log(`  • Departments: ${finalDeptCount}`);
    console.log(`  • Layers: ${finalLayerCount}`);

  } catch (error) {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

removeDuplicates();
