const mongoService = require("./mongo.service");

/**
 * Layers Service
 * Handles layer metadata and queries
 */
class LayersService {
  /**
   * Fetch GIS layer details from map_layers collection
   * @param {Array} apiReqBody - Array of layer requests with Layer_Name and optional region info
   * @returns {Promise<Array>}
   */
  async fetchLayerDetails(apiReqBody) {
    try {
      const responses = [];

      for (const item of apiReqBody) {
        const layerName = item.Layer_Name;

        // Determine region type and region name from request body
        let regionType = null;
        let regionName = null;

        if (item.District_Name) {
          regionType = "district";
          regionName = item.District_Name;
        } else if (item.Village_Name) {
          regionType = "village";
          regionName = item.Village_Name;
        } else if (item.Block_Name) {
          regionType = "block";
          regionName = item.Block_Name;
        }

        // Fetch layer metadata from map_layers collection
        const layerData = await mongoService.findOne("map_layers", {
          layer: layerName,
        });

        if (layerData) {
          const formattedItem = {
            Layer_Name: layerName,
            collection_name: layerData.collection_name,
            layerType: layerData.layer_type,
            regionType,
            regionName,
          };
          responses.push(formattedItem);
        }
      }

      return responses.slice(0, 2);
    } catch (error) {
      console.error("Error in fetchLayerDetails:", error);
      throw error;
    }
  }

  /**
   * Generic MongoDB query with filters
   * @param {string} collectionName - Collection to query
   * @param {Array} filters - Array of filter objects with key, value, operation
   * @param {number} limit - Result limit
   * @param {number} offset - Result offset
   * @param {string} distinctKey - Key for distinct query (or "false")
   * @returns {Promise<Array>}
   */
  async performMongoQuery(
    collectionName,
    filters,
    limit = 100,
    offset = 0,
    distinctKey = "false"
  ) {
    try {
      const db = await mongoService.getDatabase();
      const collection = db.collection(collectionName);

      // Build query filters from array
      const queryFilters = filters.reduce((acc, filter) => {
        const { key, value, operation } = filter;
        switch (operation) {
          case "eq":
            acc[key] = value;
            break;
          case "ne":
            acc[key] = { $ne: value };
            break;
          case "gt":
            acc[key] = { $gt: value };
            break;
          case "lt":
            acc[key] = { $lt: value };
            break;
          case "in":
            acc[key] = { $in: value };
            break;
          case "nin":
            acc[key] = { $nin: value };
            break;
          case "like":
            acc[key] = { $regex: value, $options: "i" };
            break;
          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
        return acc;
      }, {});

      // Handle distinct query
      if (distinctKey && distinctKey !== "false") {
        const distinctValues = await collection.distinct(distinctKey, queryFilters);
        return distinctValues;
      }

      // Regular query with limit and offset
      const results = await collection
        .find(queryFilters)
        .skip(offset)
        .limit(limit)
        .toArray();

      return results;
    } catch (error) {
      console.error("Error in performMongoQuery:", error);
      throw error;
    }
  }

  /**
   * Fetch LGD codes from MongoDB collection
   * @param {string} collectionName - Collection to query
   * @param {Array} filters - Filter array
   * @param {string} lgdKey - Key to extract LGD codes from
   * @returns {Promise<Array>}
   */
  async fetchLgds(collectionName, filters, lgdKey) {
    try {
      const db = await mongoService.getDatabase();
      const collection = db.collection(collectionName);

      // Build query filters
      const queryFilters = filters.reduce((acc, filter) => {
        const { key, value, operation } = filter;
        switch (operation) {
          case "eq":
            acc[key] = value;
            break;
          case "ne":
            acc[key] = { $ne: value };
            break;
          case "gt":
            acc[key] = { $gt: value };
            break;
          case "lt":
            acc[key] = { $lt: value };
            break;
          case "in":
            acc[key] = { $in: value };
            break;
          case "nin":
            acc[key] = { $nin: value };
            break;
          case "like":
            acc[key] = { $regex: value, $options: "i" };
            break;
          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
        return acc;
      }, {});

      // Get distinct LGD codes
      const lgdCodes = await collection.distinct(lgdKey, queryFilters);
      return lgdCodes;
    } catch (error) {
      console.error("Error in fetchLgds:", error);
      throw error;
    }
  }

  /**
   * Get all departments
   */
  async getDepartments() {
    try {
      return await mongoService.genericQuery("departments", {});
    } catch (error) {
      console.error("Error in getDepartments:", error);
      throw error;
    }
  }

  /**
   * Get all map layers
   */
  async getMapLayers() {
    try {
      return await mongoService.genericQuery("map_layers", {});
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
      });
    } catch (error) {
      console.error("Error in getLayersByParent:", error);
      throw error;
    }
  }
}

module.exports = new LayersService();
