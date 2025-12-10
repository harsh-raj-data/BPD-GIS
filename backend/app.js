const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const gisRoutes = require("./src/routes/gis.routes");
const constants = require("./config/constants");

// Initialize Express app
const app = express();
const port = constants.APP_PORT || 3000;

// ============================================
// MIDDLEWARE
// ============================================

// CORS configuration
const corsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
};
app.use(cors(corsOptions));

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Static files (if needed)
app.use(express.static(path.join(__dirname, "public")));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// ============================================
// ROUTES
// ============================================

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "BIPARD GIS Backend (Clean)",
    timestamp: new Date().toISOString(),
    environment: constants.ENV,
  });
});

// GIS API routes
app.use("/api", gisRoutes);

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint not found",
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  res.status(500).json({
    message: "Internal server error",
    error: constants.ENV === "development" ? err.message : undefined,
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(port, () => {
  console.log("=".repeat(50));
  console.log("BIPARD GIS Backend (Clean) - Started");
  console.log("=".repeat(50));
  console.log(`Environment: ${constants.ENV}`);
  console.log(`Server running at: http://localhost:${port}`);
  console.log(`MongoDB: ${constants.MONGO_HOST}:${constants.MONGO_PORT}/${constants.MONGO_DB}`);
  console.log("=".repeat(50));
  console.log("\nAvailable endpoints:");
  console.log(`  GET  /health - Health check`);
  console.log(`  GET  /api/gis/:tileName/:z/:x/:y.pbf - Serve tiles`);
  console.log(`  POST /api/gis/layer-details - Get layer details`);
  console.log(`  POST /api/mongo/generic - Generic MongoDB query`);
  console.log(`  GET  /api/departments - Get all departments`);
  console.log(`  GET  /api/map-layers - Get all map layers`);
  console.log("=".repeat(50));
});

module.exports = app;
