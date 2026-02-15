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
 * Boundaries API (static files)
 */
export const boundariesApi = {
  get: (level, name) => api.get(`/boundaries/${level}/${name}`),
};

/**
 * Layers API (from MongoDB)
 */
export const layersApi = {
  getDepartments: () => api.get("/departments"),
  getMapLayers: () => api.get("/layers"),
};

/**
 * District Stats API
 */
export const districtStatsApi = {
  getAll: () => api.get("/district-stats"),
  compare: (districtNames) =>
    api.get(`/district-stats/compare?districts=${districtNames.join(",")}`),
};

/**
 * Health Check API
 */
export const healthApi = {
  check: () => api.get("/health", { baseURL: API_BASE_URL }),
};

export default api;
