#!/usr/bin/env node

/**
 * District Stats Ingestion Script
 * Merges big_numbers.json (population, land, schools, etc.) with
 * per-district Anganwadi counts from AGANWADI_Apr.json into a
 * single `district_stats` collection in MongoDB.
 */

const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const MONGO_URI = `mongodb://${process.env.MONGO_HOST || "localhost"}:${process.env.MONGO_PORT || "27017"}`;
const DB_NAME = process.env.MONGO_DB || "GIS";

const BIG_NUMBERS_PATH = path.join(__dirname, "../../mongodump/geodb.big_numbers.json");
const ANGANWADI_PATH = path.join(__dirname, "../../mongodump/geodb.AGANWADI_Apr.json");

/**
 * Parse comma-separated number strings like "5,838,465" to 5838465
 */
function parseNumber(val) {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/,/g, "").trim();
    const num = Number(cleaned);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}

/**
 * Normalize district name to uppercase for matching.
 * Handles "Kaimur (Bhabua)" -> "KAIMUR (BHABUA)"
 * and Anganwadi's "KAIMUR" -> "KAIMUR"
 */
function normalizeKey(name) {
  return name.toUpperCase().trim();
}

/**
 * Map Anganwadi district names to canonical (big_numbers upper) names.
 */
const ANGANWADI_NAME_MAP = {
  KAIMUR: "KAIMUR (BHABUA)",
};

/**
 * Map big_numbers uppercase names to boundaryHierarchy keys (the canonical
 * names the frontend sends). Only mismatches need to be listed here.
 */
const CANONICAL_NAME_MAP = {
  ARWAL: "ARAWAL",
};

async function main() {
  console.log("=".repeat(60));
  console.log("District Stats Ingestion");
  console.log("=".repeat(60));

  // 1. Read source files
  console.log("\n[1/5] Reading source files...");

  if (!fs.existsSync(BIG_NUMBERS_PATH)) {
    console.error(`File not found: ${BIG_NUMBERS_PATH}`);
    process.exit(1);
  }
  if (!fs.existsSync(ANGANWADI_PATH)) {
    console.error(`File not found: ${ANGANWADI_PATH}`);
    process.exit(1);
  }

  const bigNumbers = JSON.parse(fs.readFileSync(BIG_NUMBERS_PATH, "utf-8"));
  const anganwadiRaw = JSON.parse(fs.readFileSync(ANGANWADI_PATH, "utf-8"));

  console.log(`  big_numbers: ${bigNumbers.length} districts`);
  console.log(`  AGANWADI_Apr: ${anganwadiRaw.length} records`);

  // 2. Compute per-district Anganwadi counts
  console.log("\n[2/5] Computing per-district Anganwadi counts...");

  const anganwadiCounts = {};
  for (const rec of anganwadiRaw) {
    let district = rec.properties?.District;
    if (!district) continue;
    district = normalizeKey(district);
    // Map known mismatches
    if (ANGANWADI_NAME_MAP[district]) district = ANGANWADI_NAME_MAP[district];
    if (CANONICAL_NAME_MAP[district]) district = CANONICAL_NAME_MAP[district];
    anganwadiCounts[district] = (anganwadiCounts[district] || 0) + 1;
  }

  console.log(`  Unique districts in Anganwadi: ${Object.keys(anganwadiCounts).length}`);

  // 3. Build merged documents
  console.log("\n[3/5] Merging data...");

  const documents = bigNumbers.map((row) => {
    let key = normalizeKey(row.district_name);
    // Apply canonical name mapping (match frontend boundaryHierarchy keys)
    if (CANONICAL_NAME_MAP[key]) key = CANONICAL_NAME_MAP[key];
    return {
      district_name: key,
      district_name_display: row.district_name,
      district_code: row.district_code || 0,
      population: parseNumber(row.population_in_numbers),
      total_land_area: parseNumber(row.total_land_area),
      forest_area_hectare: parseNumber(row.forest_area_in_heactare),
      agriculture_area_hectare: parseNumber(row.agriculture_area_in_heactare),
      number_of_schools: parseNumber(row.number_of_schools),
      houses_completed: parseNumber(row.number_of_houses_completed_2014_25),
      anganwadi_count: anganwadiCounts[key] || 0,
    };
  });

  console.log(`  Merged ${documents.length} district records`);

  // Show any districts missing Anganwadi data
  const missing = documents.filter((d) => d.anganwadi_count === 0);
  if (missing.length > 0) {
    console.log(`  Warning: ${missing.length} districts have 0 Anganwadi count:`);
    missing.forEach((d) => console.log(`    - ${d.district_name_display}`));
  }

  // 4. Insert into MongoDB
  console.log("\n[4/5] Inserting into MongoDB...");

  const client = new MongoClient(MONGO_URI);
  try {
    await client.connect();
    console.log(`  Connected to ${MONGO_URI}/${DB_NAME}`);

    const db = client.db(DB_NAME);

    // Drop existing collection
    const collections = await db.listCollections({ name: "district_stats" }).toArray();
    if (collections.length > 0) {
      await db.collection("district_stats").drop();
      console.log("  Dropped existing district_stats collection");
    }

    // Insert all documents
    const result = await db.collection("district_stats").insertMany(documents);
    console.log(`  Inserted ${result.insertedCount} documents`);

    // 5. Create index
    console.log("\n[5/5] Creating index...");
    await db.collection("district_stats").createIndex({ district_name: 1 });
    console.log("  Created index on district_name");

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("Done! district_stats collection ready.");
    console.log("=".repeat(60));
    console.log(`\nTest: GET http://localhost:3007/api/district-stats`);

  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
