const assetsService = require("../services/assets.service");
const Joi = require("joi");

/**
 * Add asset review
 * POST /mongo/asset-review
 */
async function addAssetReview(req, res) {
  try {
    const schema = Joi.object({
      lat: Joi.number().required(),
      long: Joi.number().required(),
      asset_id: Joi.string(),
      attribute_id: Joi.string(),
      attribute_name: Joi.string(),
      review_text: Joi.string(),
      rating: Joi.number(),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const result = await assetsService.addAssetReview(value);
    res.status(200).json(result);
  } catch (error) {
    console.error("Error in addAssetReview controller:", error);
    res.status(500).json({
      message: "Error adding review",
      error: error.message,
    });
  }
}

/**
 * Get asset reviews
 * GET /mongo/asset-review
 */
async function getAssetReviews(req, res) {
  try {
    const filters = req.query;
    const reviews = await assetsService.fetchAssetReviews(filters);
    res.status(200).json(reviews);
  } catch (error) {
    console.error("Error in getAssetReviews controller:", error);
    res.status(500).json({
      message: "Error fetching reviews",
      error: error.message,
    });
  }
}

/**
 * Add new asset
 * POST /mongo/asset-create
 */
async function addNewAsset(req, res) {
  try {
    const schema = Joi.object({
      name: Joi.string().required(),
      lat: Joi.number().required(),
      long: Joi.number().required(),
      type: Joi.string(),
      description: Joi.string(),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const result = await assetsService.addNewAsset(value);
    res.status(200).json(result);
  } catch (error) {
    console.error("Error in addNewAsset controller:", error);
    res.status(500).json({
      message: "Error adding asset",
      error: error.message,
    });
  }
}

/**
 * Get asset count by region
 * GET /gis/asset-count
 */
async function getAssetCount(req, res) {
  try {
    const schema = Joi.object({
      regionType: Joi.string().required(),
      regionCode: Joi.string().required(),
    });

    const { error, value } = schema.validate(req.query);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const results = await assetsService.fetchAssetCount(value);
    res.status(200).json(results);
  } catch (error) {
    console.error("Error in getAssetCount controller:", error);
    res.status(500).json({
      message: "Error fetching asset count",
      error: error.message,
    });
  }
}

/**
 * Find assets near polyline
 * POST /gis/count-assets
 */
async function countAssetsNearPolyline(req, res) {
  try {
    const schema = Joi.object({
      coordinates: Joi.array().items(Joi.array().length(2)).required(),
      bufferDistanceKm: Joi.number().default(4),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const { coordinates, bufferDistanceKm } = value;

    const results = await assetsService.findAssetsNearPolyline(
      coordinates,
      bufferDistanceKm
    );

    res.status(200).json(results);
  } catch (error) {
    console.error("Error in countAssetsNearPolyline controller:", error);
    res.status(500).json({
      message: "Error counting assets",
      error: error.message,
    });
  }
}

module.exports = {
  addAssetReview,
  getAssetReviews,
  addNewAsset,
  getAssetCount,
  countAssetsNearPolyline,
};
