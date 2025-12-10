/**
 * Configuration constants for BIPARD GIS Maps
 */

export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5001";

export const MAP_CONFIG = {
  center: [85.116776, 25.59947], // Bihar center
  zoom: 2, // Start from global view, will animate to zoom 8
  minZoom: 2,
  maxZoom: 22,
  style: {
    version: 8,
    sources: {
      "google-satellite": {
        type: "raster",
        tiles: [
          "https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
          "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
          "https://mt2.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
          "https://mt3.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
        ],
        tileSize: 256,
      },
    },
    layers: [
      {
        id: "google-satellite-layer",
        type: "raster",
        source: "google-satellite",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
    glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
  },
};

export const BASE_LAYER_OPTIONS = {
  Satellite: "s",
  Default: "m",
  Hybrid: "y",
};

export const LAYER_TYPES = {
  LINE: "line",
  CIRCLE: "circle",
  FILL: "fill",
};

export const BOUNDARY_TYPES = {
  ASSEMBLY: "assembly",
  BLOCK: "block",
  DISTRICT: "district",
  COMMISSIONARY: "commissionary",
  PANCHAYAT: "panchayat",
  SUB_DIVISION: "sub_division",
  VILLAGE: "village",
};
