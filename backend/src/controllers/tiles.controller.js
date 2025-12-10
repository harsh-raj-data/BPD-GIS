const tilesService = require("../services/tiles.service");

/**
 * Serve MBTiles tile
 * GET /gis/:tileName/:z/:x/:y.pbf
 */
async function serveTile(req, res) {
  try {
    const { tileName, x, y, z } = req.params;
    const { region, regionCode } = req.query;

    const ix = parseInt(x, 10);
    const iy = parseInt(y, 10);
    const iz = parseInt(z, 10);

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
    res.send(tile);
  } catch (error) {
    console.error("Error in serveTile controller:", error);
    res.status(500).json({
      message: "Error serving tile",
      error: error.message,
    });
  }
}

module.exports = {
  serveTile,
};
