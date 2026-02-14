const { MongoClient } = require("mongodb");
require("dotenv").config();
const constants = require("./constants");

let client;

async function connectToMongo() {
  try {
    if (!client) {
      // Properly encode the password
      const username = constants.MONGO_USER;
      const password = process.env.MONGO_PASSWORD;

      // Build URI with or without auth based on credentials
      let uri;
      if (username && password) {
        const encodedPassword = encodeURIComponent(password);
        uri = `mongodb://${username}:${encodedPassword}@${constants.MONGO_HOST}:${constants.MONGO_PORT}/${constants.MONGO_DB}?authSource=admin`;
      } else {
        // Local MongoDB without authentication
        uri = `mongodb://${constants.MONGO_HOST}:${constants.MONGO_PORT}/${constants.MONGO_DB}`;
      }
      console.log('Connecting to MongoDB at:', uri.replace(/:[^:@]+@/, ':****@')); // Hide password in logs

      // Create a new MongoClient with proper options
      client = new MongoClient(uri, {
        useUnifiedTopology: true,
        serverSelectionTimeoutMS: 30000,
      });

      await client.connect();
      console.log("Successfully connected to MongoDB");
    }
    return client.db(constants.MONGO_DB);
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message);

    // Reset client on error
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        console.error("Error closing MongoDB connection:", closeError.message);
      }
      client = null;
    }

    throw error;
  }
}

async function getDb(dbName) {
  await connectToMongo();
  return client.db(dbName || constants.MONGO_DB);
}

module.exports = {
  connectToMongo,
  getDb,
};
