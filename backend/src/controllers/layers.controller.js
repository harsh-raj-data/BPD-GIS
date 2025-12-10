const layersService = require("../services/layers.service");
const Joi = require("joi");

/**
 * Fetch GIS layer details
 * POST /gis/layer-details
 */
async function getLayerDetails(req, res) {
  try {
    const apiReqBody = req.body;

    if (!Array.isArray(apiReqBody)) {
      return res.status(400).json({
        message: "Request body must be an array",
      });
    }

    const layerDetails = await layersService.fetchLayerDetails(apiReqBody);

    res.status(200).json(layerDetails);
  } catch (error) {
    console.error("Error in getLayerDetails controller:", error);
    res.status(500).json({
      message: "Error fetching layer details",
      error: error.message,
    });
  }
}

/**
 * Generic MongoDB query
 * POST /mongo/generic
 */
async function genericQuery(req, res) {
  try {
    const schema = Joi.object({
      collection_name: Joi.string().required(),
      filters: Joi.array().default([]),
      limit: Joi.number().default(100),
      offset: Joi.number().default(0),
      distinct_key: Joi.string().default("false"),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const { collection_name, filters, limit, offset, distinct_key } = value;

    const results = await layersService.performMongoQuery(
      collection_name,
      filters,
      limit,
      offset,
      distinct_key
    );

    res.status(200).json(results);
  } catch (error) {
    console.error("Error in genericQuery controller:", error);
    res.status(500).json({
      message: "Error performing query",
      error: error.message,
    });
  }
}

/**
 * Fetch LGD codes
 * POST /mongo/fetch-lgd
 */
async function fetchLgds(req, res) {
  try {
    const schema = Joi.object({
      collection_name: Joi.string().required(),
      filters: Joi.array().default([]),
      lgd_key: Joi.string().required(),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({
        message: "Validation error",
        error: error.details[0].message,
      });
    }

    const { collection_name, filters, lgd_key } = value;

    const lgdCodes = await layersService.fetchLgds(
      collection_name,
      filters,
      lgd_key
    );

    res.status(200).json(lgdCodes);
  } catch (error) {
    console.error("Error in fetchLgds controller:", error);
    res.status(500).json({
      message: "Error fetching LGD codes",
      error: error.message,
    });
  }
}

/**
 * Get all departments
 * GET /departments
 */
async function getDepartments(req, res) {
  try {
    const departments = await layersService.getDepartments();
    res.status(200).json(departments);
  } catch (error) {
    console.error("Error in getDepartments controller:", error);
    res.status(500).json({
      message: "Error fetching departments",
      error: error.message,
    });
  }
}

/**
 * Get all map layers
 * GET /map-layers
 */
async function getMapLayers(req, res) {
  try {
    const layers = await layersService.getMapLayers();
    res.status(200).json(layers);
  } catch (error) {
    console.error("Error in getMapLayers controller:", error);
    res.status(500).json({
      message: "Error fetching map layers",
      error: error.message,
    });
  }
}

module.exports = {
  getLayerDetails,
  genericQuery,
  fetchLgds,
  getDepartments,
  getMapLayers,
};
