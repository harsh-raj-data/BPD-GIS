const districtStatsService = require("../services/districtStats.service");
const constants = require("../../config/constants");

/**
 * Get all district stats
 * GET /api/district-stats
 */
async function getAllDistrictStats(req, res) {
  try {
    const stats = await districtStatsService.getAllStats();
    res.status(200).json(stats);
  } catch (error) {
    console.error("Error in getAllDistrictStats:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({
      message: "Error fetching district stats",
      error: isDev ? error.message : undefined,
    });
  }
}

/**
 * Compare specific districts
 * GET /api/district-stats/compare?districts=PATNA,GAYA
 */
async function compareDistricts(req, res) {
  try {
    const { districts } = req.query;
    if (!districts) {
      return res.status(400).json({ message: "districts query parameter is required" });
    }

    const names = districts.split(",").map((n) => n.trim()).filter(Boolean);
    if (names.length === 0 || names.length > 4) {
      return res.status(400).json({ message: "Provide 1 to 4 district names" });
    }

    const stats = await districtStatsService.getStatsByDistricts(names);
    res.status(200).json(stats);
  } catch (error) {
    console.error("Error in compareDistricts:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({
      message: "Error comparing districts",
      error: isDev ? error.message : undefined,
    });
  }
}

module.exports = {
  getAllDistrictStats,
  compareDistricts,
};
