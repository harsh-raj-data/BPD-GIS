const express = require("express");
const router = express.Router();

// Controllers
const tilesController = require("../controllers/tiles.controller");
const layersController = require("../controllers/layers.controller");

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
// BOUNDARY DATA (static files)
// ============================================

// Get boundary polygons
router.get("/boundaries/:level/:name", layersController.getBoundary);

module.exports = router;
