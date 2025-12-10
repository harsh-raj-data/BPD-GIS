/**
 * Centralized API service for BIPARD GIS Backend
 */

import axios from "axios";
import { API_BASE_URL } from "../constants/config";

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Request interceptor for logging (development only)
if (process.env.NODE_ENV === "development") {
  api.interceptors.request.use(
    (config) => {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );
}

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error("[API Error]", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Departments API
 */
export const departmentsApi = {
  getAll: () => api.get("/departments"),
};

/**
 * Layers API
 */
export const layersApi = {
  getAll: () => api.get("/map-layers"),
  getDetails: (layerRequests) => api.post("/gis/layer-details", layerRequests),
};

/**
 * Tiles API
 */
export const tilesApi = {
  getTileUrl: (tileName, z, x, y, options = {}) => {
    const params = new URLSearchParams();
    if (options.region) params.append("region", options.region);
    if (options.regionCode) params.append("regionCode", options.regionCode);

    const queryString = params.toString();
    return `${API_BASE_URL}/api/gis/${tileName}/${z}/${x}/${y}.pbf${queryString ? `?${queryString}` : ""}`;
  },
};

/**
 * MongoDB Generic Query API
 */
export const mongoApi = {
  query: (collectionName, filters = [], options = {}) =>
    api.post("/mongo/generic", {
      collection_name: collectionName,
      filters,
      limit: options.limit || 100,
      skip: options.skip || 0,
      sort: options.sort,
    }),
};

/**
 * Assets API
 */
export const assetsApi = {
  create: (assetData) => api.post("/mongo/asset-create", assetData),
  addReview: (reviewData) => api.post("/mongo/asset-review", reviewData),
  getReviews: (assetId) => api.get(`/mongo/asset-review?asset_id=${assetId}`),
  countByRegion: (region, regionCode) =>
    api.get(`/gis/asset-count?region=${region}&regionCode=${regionCode}`),
  countNearPolyline: (coordinates, bufferDistanceKm = 4) =>
    api.post("/gis/count-assets", {
      coordinates,
      bufferDistanceKm,
    }),
};

/**
 * Health Check API
 */
export const healthApi = {
  check: () => api.get("/health", { baseURL: API_BASE_URL }),
};

export default api;
