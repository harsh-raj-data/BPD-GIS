const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const gisRoutes = require("./src/routes/gis.routes");
const constants = require("./config/constants");
const { connectToMongo } = require("./config/mongo-db");

// Initialize Express app
const app = express();
const port = constants.APP_PORT;

// ============================================
// MIDDLEWARE
// ============================================

const corsOptions = {
  origin: constants.ENV === "production"
    ? (process.env.CORS_ORIGIN || "http://localhost:3007")
    : "*",
  methods: ["GET"],
};
app.use(cors(corsOptions));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve static files from public folder (once)
app.use(express.static(path.join(__dirname, "public")));

// Request logging (development only)
if (constants.ENV === "development") {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// ============================================
// ROUTES
// ============================================

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "BIPARD GIS Backend",
    timestamp: new Date().toISOString(),
    environment: constants.ENV,
  });
});

app.use("/api", gisRoutes);

// ============================================
// SERVE REACT FRONTEND (SPA)
// ============================================

// Handle React Router - serve index.html for all non-API routes
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) {
    return next();
  }
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint not found",
    path: req.path,
  });
});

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

app.listen(port, async () => {
  console.log("=".repeat(55));
  console.log("  BPD GIS Backend - Started");
  console.log("=".repeat(55));
  console.log(`  Local Server: http://localhost:${port}`);
  console.log("  Layers: MBTiles (local files)");
  console.log("  Boundaries: Static JSON (local files)");

  // Test MongoDB connection (non-blocking — tiles/boundaries work without it)
  try {
    await connectToMongo();
    console.log("  MongoDB: Connected successfully");
  } catch (error) {
    console.warn("  MongoDB: Connection failed —", error.message);
    console.warn("  (Tile and boundary endpoints still work)");
  }

  console.log("=".repeat(55));
});

module.exports = app;
