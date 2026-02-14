/**
 * Rebuild AGANWADI_Apr.mbtiles from local JSON — deduplicates by UniqueCode.
 * No MongoDB needed.
 *
 * Run: node scripts/rebuild-aganwadi-mbtiles.js
 */

const Database = require("better-sqlite3");
const geojsonvt = require("geojson-vt").default || require("geojson-vt");
const vtpbf = require("vt-pbf");
const zlib = require("zlib");
const path = require("path");
const fs = require("fs");

const INPUT_PATH = path.join(__dirname, "..", "..", "mongodump", "geodb.AGANWADI_Apr.json");
const OUTPUT_PATH = path.join(__dirname, "..", "src", "tiles", "AGANWADI_Apr.mbtiles");

const MIN_ZOOM = 0;
const MAX_ZOOM = 14;
const LAYER_NAME = "AGANWADI_Apr";

function main() {
  console.log("=".repeat(60));
  console.log("  AGANWADI MBTiles Rebuilder (from local JSON, deduplicated)");
  console.log("=".repeat(60));

  // Read JSON
  console.log("\n[1/5] Reading local JSON...");
  const raw = JSON.parse(fs.readFileSync(INPUT_PATH, "utf-8"));
  console.log(`       Total documents in file: ${raw.length}`);

  // Deduplicate by UniqueCode
  console.log("[2/5] Deduplicating by UniqueCode...");
  const seen = new Set();
  const unique = [];
  let skippedNoCode = 0;
  let skippedDup = 0;

  for (const doc of raw) {
    const code = doc.properties?.UniqueCode;
    if (!code) {
      skippedNoCode++;
      continue;
    }
    if (seen.has(code)) {
      skippedDup++;
      continue;
    }
    seen.add(code);
    unique.push(doc);
  }

  console.log(`       Unique: ${unique.length}  |  Dup removed: ${skippedDup}  |  No code: ${skippedNoCode}`);

  // Convert to GeoJSON features
  console.log("[3/5] Building GeoJSON FeatureCollection...");
  const features = unique
    .map((doc) => {
      const props = { ...doc.properties };
      return {
        type: "Feature",
        properties: props,
        geometry: doc.geometry,
      };
    })
    .filter((f) => {
      if (!f.geometry || !f.geometry.coordinates) return false;
      const [lng, lat] = f.geometry.coordinates;
      // Must be in Bihar region
      return lng > 80 && lng < 92 && lat > 20 && lat < 32;
    });

  console.log(`       Valid features: ${features.length}`);

  const geojson = { type: "FeatureCollection", features };

  // Bounds
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  for (const f of features) {
    const [lng, lat] = f.geometry.coordinates;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const bounds = [minLng, minLat, maxLng, maxLat];
  const center = [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
  console.log(`       Bounds: [${bounds.map((b) => b.toFixed(4)).join(", ")}]`);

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

  // Delete old file
  if (fs.existsSync(OUTPUT_PATH)) {
    fs.unlinkSync(OUTPUT_PATH);
    console.log("       Deleted old MBTiles file");
  }

  // Create MBTiles
  console.log("[5/5] Writing MBTiles...");
  const sqliteDb = new Database(OUTPUT_PATH);

  sqliteDb.exec(`
    CREATE TABLE metadata (name TEXT, value TEXT);
    CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB);
    CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row);
  `);

  // Metadata
  const metadata = {
    name: "AGANWADI_Apr",
    format: "pbf",
    bounds: bounds.join(","),
    center: `${center[0]},${center[1]},7`,
    minzoom: String(MIN_ZOOM),
    maxzoom: String(MAX_ZOOM),
    type: "overlay",
    description: "Anganwadi Centers in Bihar (deduplicated)",
    version: "2.0.0",
    json: JSON.stringify({
      vector_layers: [
        {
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
            Remarks: "String",
          },
        },
      ],
    }),
  };

  const insertMeta = sqliteDb.prepare("INSERT INTO metadata (name, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(metadata)) {
    insertMeta.run(key, value);
  }

  // Tiles
  const insertTile = sqliteDb.prepare(
    "INSERT OR REPLACE INTO tiles (zoom_level, tile_column, tile_row, tile_data) VALUES (?, ?, ?, ?)"
  );
  const insertMany = sqliteDb.transaction((tiles) => {
    for (const t of tiles) insertTile.run(t.z, t.x, t.y, t.data);
  });

  let tileCount = 0;
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const tiles = [];
    const n = 1 << z;

    const minTileX = Math.max(0, Math.floor(((bounds[0] + 180) / 360) * n));
    const maxTileX = Math.min(n - 1, Math.floor(((bounds[2] + 180) / 360) * n));

    const latRad1 = (bounds[1] * Math.PI) / 180;
    const latRad2 = (bounds[3] * Math.PI) / 180;
    const minTileY = Math.max(0, Math.floor(((1 - Math.log(Math.tan(latRad2) + 1 / Math.cos(latRad2)) / Math.PI) / 2) * n));
    const maxTileY = Math.min(n - 1, Math.floor(((1 - Math.log(Math.tan(latRad1) + 1 / Math.cos(latRad1)) / Math.PI) / 2) * n));

    for (let x = minTileX; x <= maxTileX; x++) {
      for (let y = minTileY; y <= maxTileY; y++) {
        const tile = tileIndex.getTile(z, x, y);
        if (tile && tile.features && tile.features.length > 0) {
          const pbf = vtpbf.fromGeojsonVt({ [LAYER_NAME]: tile }, { version: 2 });
          const gzipped = zlib.gzipSync(Buffer.from(pbf));
          const tmsY = (1 << z) - 1 - y;
          tiles.push({ z, x, y: tmsY, data: gzipped });
        }
      }
    }

    if (tiles.length > 0) {
      insertMany(tiles);
      tileCount += tiles.length;
    }
    console.log(`       Zoom ${z}: ${tiles.length} tiles`);
  }

  console.log(`\n       Total tiles: ${tileCount}`);
  sqliteDb.close();

  const sizeMB = (fs.statSync(OUTPUT_PATH).size / (1024 * 1024)).toFixed(1);
  console.log("\n" + "=".repeat(60));
  console.log(`  Done! ${OUTPUT_PATH}`);
  console.log(`  Size: ${sizeMB} MB  |  Features: ${features.length}`);
  console.log("=".repeat(60));
}

main();
