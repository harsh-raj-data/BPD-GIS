const express = require("express");
const router = express.Router();

// Controllers
const tilesController = require("../controllers/tiles.controller");
const layersController = require("../controllers/layers.controller");
const assetsController = require("../controllers/assets.controller");

/**
 * GIS Routes - Clean implementation
 */

// ============================================
// TILES ENDPOINTS
// ============================================

// Serve MBTiles
router.get("/gis/:tileName/:z/:x/:y.pbf", tilesController.serveTile);

// ============================================
// LAYERS ENDPOINTS
// ============================================

// Get layer details
router.post("/gis/layer-details", layersController.getLayerDetails);

// Get departments
router.get("/departments", layersController.getDepartments);

// Get all map layers
router.get("/map-layers", layersController.getMapLayers);

// ============================================
// MONGODB GENERIC QUERIES
// ============================================

// Generic MongoDB query
router.post("/mongo/generic", layersController.genericQuery);

// Fetch LGD codes
router.post("/mongo/fetch-lgd", layersController.fetchLgds);

// ============================================
// ASSETS ENDPOINTS
// ============================================

// Asset reviews
router.post("/mongo/asset-review", assetsController.addAssetReview);
router.get("/mongo/asset-review", assetsController.getAssetReviews);

// New assets
router.post("/mongo/asset-create", assetsController.addNewAsset);

// Asset count by region
router.get("/gis/asset-count", assetsController.getAssetCount);

// Count assets near polyline
router.post("/gis/count-assets", assetsController.countAssetsNearPolyline);

module.exports = router;
