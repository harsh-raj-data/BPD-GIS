const mongoService = require("./mongo.service");

/**
 * Layers Service
 * Fetches department and layer metadata from MongoDB
 */
class LayersService {
  /**
   * Get all departments, sorted by id, excluding _id
   */
  async getDepartments() {
    try {
      return await mongoService.genericQuery("departments", {}, {
        projection: { _id: 0 },
        sort: { id: 1 },
      });
    } catch (error) {
      console.error("Error in getDepartments:", error);
      throw error;
    }
  }

  /**
   * Get all map layers, sorted by id, excluding _id
   */
  async getMapLayers() {
    try {
      return await mongoService.genericQuery("map_layers", {}, {
        projection: { _id: 0 },
        sort: { id: 1 },
      });
    } catch (error) {
      console.error("Error in getMapLayers:", error);
      throw error;
    }
  }

  /**
   * Get layers by parent ID
   */
  async getLayersByParent(parentId) {
    try {
      return await mongoService.genericQuery("map_layers", {
        parent_id: parseInt(parentId),
      }, {
        projection: { _id: 0 },
        sort: { id: 1 },
      });
    } catch (error) {
      console.error("Error in getLayersByParent:", error);
      throw error;
    }
  }
}

module.exports = new LayersService();
