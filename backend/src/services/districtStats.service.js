const mongoService = require("./mongo.service");

/**
 * District Stats Service
 * Queries the district_stats collection
 */
class DistrictStatsService {
  /**
   * Get all district stats, sorted by name, excluding _id
   */
  async getAllStats() {
    return await mongoService.genericQuery("district_stats", {}, {
      projection: { _id: 0 },
      sort: { district_name: 1 },
    });
  }

  /**
   * Get stats for specific districts (by uppercase name)
   * @param {string[]} names - Array of district names (uppercase)
   */
  async getStatsByDistricts(names) {
    const upperNames = names.map((n) => n.toUpperCase().trim());
    return await mongoService.genericQuery("district_stats", {
      district_name: { $in: upperNames },
    }, {
      projection: { _id: 0 },
      sort: { district_name: 1 },
    });
  }
}

module.exports = new DistrictStatsService();
