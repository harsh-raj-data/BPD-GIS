const tilesService = require("../services/tiles.service");
const constants = require("../../config/constants");

// Valid zoom range for tiles
const MIN_ZOOM = 0;
const MAX_ZOOM = 22;

/**
 * Serve MBTiles tile
 * GET /gis/:tileName/:z/:x/:y.pbf
 */
async function serveTile(req, res) {
  try {
    const { tileName, x, y, z } = req.params;

    // Validate tileName against whitelist (prevents path traversal)
    if (!constants.VALID_TILE_NAMES.has(tileName)) {
      return res.status(400).json({ message: "Invalid tile layer name" });
    }

    const ix = parseInt(x, 10);
    const iy = parseInt(y, 10);
    const iz = parseInt(z, 10);

    // Validate numeric params
    if (isNaN(ix) || isNaN(iy) || isNaN(iz)) {
      return res.status(400).json({ message: "Invalid tile coordinates" });
    }

    if (iz < MIN_ZOOM || iz > MAX_ZOOM) {
      return res.status(400).json({ message: "Zoom level out of range" });
    }

    const { region, regionCode } = req.query;

    // Get tile from service
    const { tile, headers } = await tilesService.getTile(
      tileName,
      iz,
      ix,
      iy,
      { region, regionCode }
    );

    // Send tile with appropriate headers
    res.set(headers);
    if (tile) {
      res.set("Content-Length", tile.length);
    }
    res.send(tile);
  } catch (error) {
    console.error("Error in serveTile controller:", error);
    const isDev = constants.ENV === "development";
    res.status(500).json({
      message: "Error serving tile",
      error: isDev ? error.message : undefined,
    });
  }
}

module.exports = {
  serveTile,
};
