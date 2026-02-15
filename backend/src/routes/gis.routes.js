const express = require("express");
const router = express.Router();

// Controllers
const tilesController = require("../controllers/tiles.controller");
const layersController = require("../controllers/layers.controller");
const districtStatsController = require("../controllers/districtStats.controller");

/**
 * GIS Routes
 */

// ============================================
// LAYER METADATA (from MongoDB)
// ============================================

router.get("/departments", layersController.getDepartments);
router.get("/layers", layersController.getMapLayers);

// ============================================
// TILES ENDPOINTS
// ============================================

// Serve MBTiles
router.get("/gis/:tileName/:z/:x/:y.pbf", tilesController.serveTile);

// ============================================
// DISTRICT STATS (from MongoDB)
// ============================================

router.get("/district-stats/compare", districtStatsController.compareDistricts);
router.get("/district-stats", districtStatsController.getAllDistrictStats);

// ============================================
// BOUNDARY DATA (static files)
// ============================================

// Get boundary polygons
router.get("/boundaries/:level/:name", layersController.getBoundary);

module.exports = router;
