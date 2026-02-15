const path = require("path");
const fs = require("fs");
const layersService = require("../services/layers.service");
const constants = require("../../config/constants");

const BOUNDARIES_DIR = path.join(__dirname, "..", "data", "boundaries");

// Valid boundary levels
const VALID_LEVELS = new Set(["districts", "blocks", "panchayats", "villages"]);

// Validate a boundary name: only alphanumeric, spaces, hyphens, underscores allowed
const SAFE_NAME_RE = /^[a-zA-Z0-9 _\-().]+$/;

/**
 * Get all departments from MongoDB
 */
async function getDepartments(req, res) {
  try {
    const departments = await layersService.getDepartments();
    res.status(200).json(departments);
  } catch (error) {
    console.error("Error in getDepartments controller:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({ message: "Error fetching departments", error: isDev ? error.message : undefined });
  }
}

/**
 * Get all map layers from MongoDB
 */
async function getMapLayers(req, res) {
  try {
    const layers = await layersService.getMapLayers();
    res.status(200).json(layers);
  } catch (error) {
    console.error("Error in getMapLayers controller:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({ message: "Error fetching map layers", error: isDev ? error.message : undefined });
  }
}

/**
 * Get boundary polygon(s) from static files
 * GET /boundaries/:level/:name
 */
async function getBoundary(req, res) {
  try {
    const { level, name } = req.params;

    // Validate level
    if (!VALID_LEVELS.has(level)) {
      return res.status(400).json({ message: "Invalid boundary level" });
    }

    // Validate name to prevent path traversal
    if (!SAFE_NAME_RE.test(name)) {
      return res.status(400).json({ message: "Invalid boundary name" });
    }

    let filePath;
    if (level === "districts") {
      filePath = path.join(BOUNDARIES_DIR, "districts.json");
    } else {
      filePath = path.join(BOUNDARIES_DIR, level, `${name}.json`);
    }

    // Ensure resolved path stays within BOUNDARIES_DIR (defense-in-depth)
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(path.resolve(BOUNDARIES_DIR))) {
      return res.status(400).json({ message: "Invalid boundary path" });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Boundary data not found" });
    }

    let data;
    try {
      data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    } catch (parseErr) {
      console.error("Error parsing boundary JSON:", parseErr);
      return res.status(500).json({ message: "Corrupt boundary data file" });
    }

    res.status(200).json(data);
  } catch (error) {
    console.error("Error in getBoundary controller:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({ message: "Error fetching boundary", error: isDev ? error.message : undefined });
  }
}

module.exports = {
  getDepartments,
  getMapLayers,
  getBoundary,
};
