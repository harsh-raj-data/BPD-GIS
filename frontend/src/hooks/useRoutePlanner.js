/**
 * useRoutePlanner — core state + API calls for route planning.
 *
 * Geocodes locations via Nominatim, fetches routes via OSRM,
 * computes buffer polygon via Turf.js.
 */

import { useState, useCallback, useRef } from "react";
import { buffer as turfBuffer, lineString, bbox } from "@turf/turf";

// Photon (Komoot) — excellent fuzzy search, POIs, landmarks (like Google Maps)
const PHOTON_URL = "https://photon.komoot.io/api/";
// Nominatim — fallback for anything Photon misses
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

// Bihar center for location bias
const BIHAR_CENTER = { lat: 25.6, lon: 85.1 };

/** Build a readable label from Photon feature properties */
function buildPhotonLabel(props) {
  const parts = [];
  if (props.name) parts.push(props.name);
  if (props.street && props.street !== props.name) parts.push(props.street);
  if (props.city && props.city !== props.name) parts.push(props.city);
  else if (props.county && props.county !== props.name) parts.push(props.county);
  if (props.state) parts.push(props.state);
  if (props.country) parts.push(props.country);
  return parts.join(", ") || "Unknown location";
}

export function useRoutePlanner() {
  const [routeMode, setRouteMode] = useState(false);
  const [origin, setOrigin] = useState(null); // { label, lon, lat }
  const [destination, setDestination] = useState(null);
  const [routeGeometry, setRouteGeometry] = useState(null); // GeoJSON LineString
  const [routeDistance, setRouteDistance] = useState(null); // km
  const [routeDuration, setRouteDuration] = useState(null); // minutes
  const [bufferDistance, setBufferDistanceState] = useState(10); // km
  const [bufferPolygon, setBufferPolygon] = useState(null); // GeoJSON Polygon
  const [selectedAnalysisLayers, setSelectedAnalysisLayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [geocodeLoading, setGeocodeLoading] = useState(false);

  const fetchIdRef = useRef(0);

  /**
   * Search locations via Photon (primary) + Nominatim (fallback).
   * Photon has excellent fuzzy matching for POIs, landmarks, businesses —
   * much closer to Google Maps quality than Nominatim alone.
   */
  const searchLocation = useCallback(async (query) => {
    if (!query || query.length < 2) return [];
    setGeocodeLoading(true);
    try {
      let results = [];

      // ── 1. Photon (primary) — great fuzzy search, biased toward Bihar ──
      try {
        const photonParams = new URLSearchParams({
          q: query,
          lat: String(BIHAR_CENTER.lat),
          lon: String(BIHAR_CENTER.lon),
          limit: "7",
          lang: "en",
        });
        const res = await fetch(`${PHOTON_URL}?${photonParams}`);
        if (res.ok) {
          const data = await res.json();
          if (data.features && data.features.length > 0) {
            results = data.features.map((f) => ({
              label: buildPhotonLabel(f.properties),
              lon: f.geometry.coordinates[0],
              lat: f.geometry.coordinates[1],
            }));
          }
        }
      } catch {
        // Photon down — fall through to Nominatim
      }

      // ── 2. Nominatim (fallback) — if Photon returned nothing ──
      if (results.length === 0) {
        try {
          const nomParams = new URLSearchParams({
            q: query,
            format: "json",
            limit: "7",
            addressdetails: "1",
            dedupe: "1",
          });
          const res = await fetch(`${NOMINATIM_URL}?${nomParams}`, {
            headers: { "Accept-Language": "en" },
          });
          if (res.ok) {
            const data = await res.json();
            results = data.map((item) => ({
              label: item.display_name,
              lon: parseFloat(item.lon),
              lat: parseFloat(item.lat),
            }));
          }
        } catch {
          // Both failed
        }
      }

      // Deduplicate by coordinates (rounded to ~100m)
      const seen = new Set();
      return results.filter((r) => {
        const key = `${r.lon.toFixed(3)},${r.lat.toFixed(3)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    } catch (err) {
      console.error("[useRoutePlanner] searchLocation error:", err);
      return [];
    } finally {
      setGeocodeLoading(false);
    }
  }, []);

  /** Compute buffer from route geometry */
  const computeBuffer = useCallback((geometry, km) => {
    if (!geometry || !geometry.coordinates || geometry.coordinates.length < 2) {
      setBufferPolygon(null);
      return;
    }
    try {
      const line = lineString(geometry.coordinates);
      const buffered = turfBuffer(line, km, { units: "kilometers" });
      setBufferPolygon(buffered);
    } catch (err) {
      console.error("[useRoutePlanner] buffer error:", err);
      setBufferPolygon(null);
    }
  }, []);

  /** Fetch route from OSRM */
  const fetchRoute = useCallback(async (orig, dest) => {
    if (!orig || !dest) return;

    const thisId = ++fetchIdRef.current;
    setLoading(true);

    try {
      const url = `${OSRM_URL}/${orig.lon},${orig.lat};${dest.lon},${dest.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`OSRM error: ${res.status}`);
      const data = await res.json();

      if (fetchIdRef.current !== thisId) return;

      if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
        console.error("[useRoutePlanner] No route found");
        setRouteGeometry(null);
        setRouteDistance(null);
        setRouteDuration(null);
        setBufferPolygon(null);
        return;
      }

      const route = data.routes[0];
      const geom = route.geometry;
      setRouteGeometry(geom);
      setRouteDistance((route.distance / 1000).toFixed(1)); // metres -> km
      setRouteDuration(Math.round(route.duration / 60)); // seconds -> minutes

      // Compute buffer with current bufferDistance
      computeBuffer(geom, bufferDistance);
    } catch (err) {
      console.error("[useRoutePlanner] fetchRoute error:", err);
      if (fetchIdRef.current === thisId) {
        setRouteGeometry(null);
        setRouteDistance(null);
        setRouteDuration(null);
        setBufferPolygon(null);
      }
    } finally {
      if (fetchIdRef.current === thisId) setLoading(false);
    }
  }, [bufferDistance, computeBuffer]);

  /** Set origin and auto-fetch route if destination exists */
  const handleSetOrigin = useCallback((loc) => {
    setOrigin(loc);
    if (loc && destination) fetchRoute(loc, destination);
  }, [destination, fetchRoute]);

  /** Set destination and auto-fetch route if origin exists */
  const handleSetDestination = useCallback((loc) => {
    setDestination(loc);
    if (origin && loc) fetchRoute(origin, loc);
  }, [origin, fetchRoute]);

  /** Swap origin and destination */
  const swapOriginDestination = useCallback(() => {
    setOrigin((prevOrigin) => {
      setDestination((prevDest) => {
        if (prevOrigin && prevDest) {
          // Fetch route with swapped values
          fetchRoute(prevDest, prevOrigin);
        }
        return prevOrigin;
      });
      return destination;
    });
  }, [destination, fetchRoute]);

  /** Update buffer distance and recompute buffer */
  const setBufferDistance = useCallback((km) => {
    setBufferDistanceState(km);
    if (routeGeometry) {
      computeBuffer(routeGeometry, km);
    }
  }, [routeGeometry, computeBuffer]);

  /** Toggle a layer in the analysis selection */
  const toggleAnalysisLayer = useCallback((layerCollectionName) => {
    setSelectedAnalysisLayers((prev) => {
      if (prev.includes(layerCollectionName)) {
        return prev.filter((l) => l !== layerCollectionName);
      }
      return [...prev, layerCollectionName];
    });
  }, []);

  /** Enable route planner mode */
  const enableRoutePlanner = useCallback(() => {
    setRouteMode(true);
  }, []);

  /** Disable route planner mode and clear all state */
  const disableRoutePlanner = useCallback(() => {
    fetchIdRef.current++;
    setRouteMode(false);
    setOrigin(null);
    setDestination(null);
    setRouteGeometry(null);
    setRouteDistance(null);
    setRouteDuration(null);
    setBufferDistanceState(10);
    setBufferPolygon(null);
    setSelectedAnalysisLayers([]);
    setLoading(false);
    setGeocodeLoading(false);
  }, []);

  /** Clear just the route (keep mode active) */
  const clearRoute = useCallback(() => {
    fetchIdRef.current++;
    setOrigin(null);
    setDestination(null);
    setRouteGeometry(null);
    setRouteDistance(null);
    setRouteDuration(null);
    setBufferPolygon(null);
    setSelectedAnalysisLayers([]);
    setLoading(false);
  }, []);

  return {
    routeMode,
    origin,
    destination,
    routeGeometry,
    routeDistance,
    routeDuration,
    bufferDistance,
    bufferPolygon,
    selectedAnalysisLayers,
    loading,
    geocodeLoading,
    searchLocation,
    setOrigin: handleSetOrigin,
    setDestination: handleSetDestination,
    swapOriginDestination,
    setBufferDistance,
    toggleAnalysisLayer,
    enableRoutePlanner,
    disableRoutePlanner,
    clearRoute,
  };
}
