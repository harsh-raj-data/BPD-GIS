#!/usr/bin/env node

/**
 * Fix coordinate precision in GeoJSON files
 * Divides coordinates by 10 to correct decimal point errors
 */

const fs = require("fs");
const path = require("path");

const FILES_TO_FIX = [
  "../../../Youth Arts and Culture/Museums.geojson",
  "../../../Youth Arts and Culture/Archaeological_Sites.geojson",
  "../../../Youth Arts and Culture/Cultural_Sites.geojson",
];

function fixCoordinates(coords) {
  if (Array.isArray(coords[0])) {
    // Recursively fix nested arrays
    return coords.map(fixCoordinates);
  } else {
    // Fix coordinate pair - divide by 10
    return coords.map(c => c / 10);
  }
}

function fixGeoJSON(filePath) {
  const fullPath = path.resolve(__dirname, filePath);

  console.log(`Processing: ${path.basename(filePath)}`);

  if (!fs.existsSync(fullPath)) {
    console.log(`  ⚠ File not found`);
    return;
  }

  const content = fs.readFileSync(fullPath, "utf8");
  const geojson = JSON.parse(content);

  if (geojson.type === "FeatureCollection" && geojson.features) {
    let fixed = 0;

    geojson.features.forEach(feature => {
      if (feature.geometry && feature.geometry.coordinates) {
        const coords = feature.geometry.coordinates;

        // Check if coordinates need fixing (> 100 indicates wrong decimal)
        const needsFix = Array.isArray(coords) &&
                        (Math.abs(coords[0]) > 100 || Math.abs(coords[1]) > 100);

        if (needsFix) {
          feature.geometry.coordinates = fixCoordinates(coords);
          fixed++;
        }
      }
    });

    if (fixed > 0) {
      // Write fixed file
      fs.writeFileSync(fullPath, JSON.stringify(geojson, null, 2));
      console.log(`  ✓ Fixed ${fixed} features`);
    } else {
      console.log(`  ✓ No fixes needed`);
    }
  }
}

console.log("=".repeat(60));
console.log("Fixing GeoJSON Coordinates");
console.log("=".repeat(60));

FILES_TO_FIX.forEach(fixGeoJSON);

console.log("\n✓ Complete! Run data ingestion again.");
