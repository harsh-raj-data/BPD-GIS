const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const gisRoutes = require("./src/routes/gis.routes");
const constants = require("./config/constants");

// Initialize Express app
const app = express();
const port = constants.APP_PORT || 5001;

// ============================================
// MIDDLEWARE
// ============================================

const corsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
};
app.use(cors(corsOptions));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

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

// Serve static files from public folder
app.use(express.static(path.join(__dirname, "public")));

// Handle React Router - serve index.html for all non-API routes
app.get("*", (req, res, next) => {
  // Skip API routes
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

app.listen(port, () => {
  console.log("=".repeat(55));
  console.log("  BIPARD GIS Backend - Started");
  console.log("=".repeat(55));
  console.log(`  Local Server: http://localhost:${port}`);
  console.log(`  MongoDB: ${constants.MONGO_HOST}:${constants.MONGO_PORT}/${constants.MONGO_DB}`);
  console.log("=".repeat(55));
});

module.exports = app;
