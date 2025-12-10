require("dotenv").config();

module.exports = {
  ENV: process.env.ENV || "development",
  APP_PORT: process.env.APP_PORT || 3000,
  BASE_URL: process.env.BASE_URL || "http://localhost:3000",

  // MongoDB Configuration
  MONGO_HOST: process.env.MONGO_HOST || "localhost",
  MONGO_PORT: process.env.MONGO_PORT || "27017",
  MONGO_DB: process.env.MONGO_DB || "geodb",
  MONGO_USER: process.env.MONGO_USER,
  MONGO_PASSWORD: process.env.MONGO_PASSWORD,
};
