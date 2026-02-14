const mongoDataSource = require("../../config/mongo-db");

/**
 * Generic MongoDB Service
 * Provides common database operations
 */
class MongoService {
  /**
   * Get MongoDB database instance
   */
  async getDatabase(dbName) {
    if (dbName) return await mongoDataSource.getDb(dbName);
    return await mongoDataSource.connectToMongo();
  }

  /**
   * Generic query to any collection
   * @param {string} collectionName - Name of the collection
   * @param {object} filters - MongoDB query filters
   * @param {object} options - Query options (limit, skip, sort, projection)
   */
  async genericQuery(collectionName, filters = {}, options = {}) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);

      const {
        limit = 0,
        skip = 0,
        sort = {},
        projection = {},
      } = options;

      const cursor = collection
        .find(filters, { projection })
        .sort(sort)
        .skip(skip);

      if (limit > 0) {
        cursor.limit(limit);
      }

      const results = await cursor.toArray();
      return results;
    } catch (error) {
      console.error(`Error in genericQuery for ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Find one document
   */
  async findOne(collectionName, query) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);
      return await collection.findOne(query);
    } catch (error) {
      console.error(`Error in findOne for ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Insert one document
   */
  async insertOne(collectionName, document) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);
      return await collection.insertOne(document);
    } catch (error) {
      console.error(`Error in insertOne for ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Update one document
   */
  async updateOne(collectionName, filter, update) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);
      return await collection.updateOne(filter, update);
    } catch (error) {
      console.error(`Error in updateOne for ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Count documents
   */
  async count(collectionName, filter = {}) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);
      return await collection.countDocuments(filter);
    } catch (error) {
      console.error(`Error in count for ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Aggregate query
   */
  async aggregate(collectionName, pipeline) {
    try {
      const db = await this.getDatabase();
      const collection = db.collection(collectionName);
      return await collection.aggregate(pipeline).toArray();
    } catch (error) {
      console.error(`Error in aggregate for ${collectionName}:`, error);
      throw error;
    }
  }
}

module.exports = new MongoService();
