const path = require("path");
const fs = require("fs");
const layersService = require("../services/layers.service");

const BOUNDARIES_DIR = path.join(__dirname, "..", "data", "boundaries");

/**
 * Get all departments from MongoDB
 */
async function getDepartments(req, res) {
  try {
    const departments = await layersService.getDepartments();
    res.status(200).json(departments);
  } catch (error) {
    console.error("Error in getDepartments controller:", error);
    res.status(500).json({ message: "Error fetching departments", error: error.message });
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
    res.status(500).json({ message: "Error fetching map layers", error: error.message });
  }
}

/**
 * Get boundary polygon(s) from static files
 * GET /boundaries/:level/:name
 */
async function getBoundary(req, res) {
  try {
    const { level, name } = req.params;
    let filePath;

    if (level === "districts") {
      filePath = path.join(BOUNDARIES_DIR, "districts.json");
    } else if (["blocks", "panchayats", "villages"].includes(level)) {
      filePath = path.join(BOUNDARIES_DIR, level, `${name}.json`);
    } else {
      return res.status(400).json({ message: "Invalid boundary level" });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Boundary data not found" });
    }

    const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    res.status(200).json(data);
  } catch (error) {
    console.error("Error in getBoundary controller:", error);
    res.status(500).json({ message: "Error fetching boundary", error: error.message });
  }
}

module.exports = {
  getDepartments,
  getMapLayers,
  getBoundary,
};
