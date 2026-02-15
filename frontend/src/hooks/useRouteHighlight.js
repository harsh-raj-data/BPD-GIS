/**
 * useRouteHighlight — draws the route line, buffer polygon,
 * origin/destination markers, and an inverse mask that clips
 * tile data layers so they only appear inside the buffer zone.
 *
 * Layer order (bottom → top):
 *   satellite base → tile data layers (layer-*) → MASK → buffer fill → buffer outline → route line → markers
 *
 * IMPORTANT: Sources/layers are created once and updated via setData()
 * to avoid glitchy remove-then-readd cycles.
 */

import { useEffect, useCallback, useRef } from "react";
import { bbox } from "@turf/turf";

const ROUTE_MASK_SRC = "route-mask-src";
const ROUTE_MASK_LAYER = "route-mask-fill";
const ROUTE_LINE_SRC = "route-line-src";
const ROUTE_LINE_LAYER = "route-line-layer";
const ROUTE_BUFFER_SRC = "route-buffer-src";
const ROUTE_BUFFER_FILL = "route-buffer-fill";
const ROUTE_BUFFER_OUTLINE = "route-buffer-outline";
const ROUTE_MARKERS_SRC = "route-markers-src";
const ROUTE_MARKERS_LAYER = "route-markers-layer";

const EMPTY_FC = { type: "FeatureCollection", features: [] };

const WORLD_RING = [
  [-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90],
];

const ROUTE_LAYER_IDS = new Set([
  ROUTE_MASK_LAYER, ROUTE_BUFFER_FILL, ROUTE_BUFFER_OUTLINE,
  ROUTE_LINE_LAYER, ROUTE_MARKERS_LAYER,
]);

function buildMaskGeoJSON(bufferPolygon) {
  if (!bufferPolygon || !bufferPolygon.geometry) return null;
  const geom = bufferPolygon.geometry;
  let holes;
  if (geom.type === "Polygon") {
    holes = geom.coordinates;
  } else if (geom.type === "MultiPolygon") {
    holes = geom.coordinates.flat(1);
  } else {
    return null;
  }
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [WORLD_RING, ...holes] },
  };
}

export function useRouteHighlight(map, routeGeometry, bufferPolygon, origin, destination) {
  const activeRef = useRef(false);
  // Track last route id so fitBounds only fires on new routes, not buffer changes
  const lastRouteRef = useRef(null);

  /** Remove all route layers/sources */
  const cleanup = useCallback(() => {
    if (!map) return;
    try {
      if (map.getLayer(ROUTE_MARKERS_LAYER)) map.removeLayer(ROUTE_MARKERS_LAYER);
      if (map.getLayer(ROUTE_LINE_LAYER)) map.removeLayer(ROUTE_LINE_LAYER);
      if (map.getLayer(ROUTE_BUFFER_OUTLINE)) map.removeLayer(ROUTE_BUFFER_OUTLINE);
      if (map.getLayer(ROUTE_BUFFER_FILL)) map.removeLayer(ROUTE_BUFFER_FILL);
      if (map.getLayer(ROUTE_MASK_LAYER)) map.removeLayer(ROUTE_MASK_LAYER);
      if (map.getSource(ROUTE_MARKERS_SRC)) map.removeSource(ROUTE_MARKERS_SRC);
      if (map.getSource(ROUTE_LINE_SRC)) map.removeSource(ROUTE_LINE_SRC);
      if (map.getSource(ROUTE_BUFFER_SRC)) map.removeSource(ROUTE_BUFFER_SRC);
      if (map.getSource(ROUTE_MASK_SRC)) map.removeSource(ROUTE_MASK_SRC);
    } catch { /* map disposed */ }
    activeRef.current = false;
    lastRouteRef.current = null;
  }, [map]);

  /** Ensure tile layers sit below mask, route layers sit above */
  const enforceLayerOrder = useCallback(() => {
    if (!map || !activeRef.current) return;
    try {
      if (!map.getLayer(ROUTE_MASK_LAYER)) return;

      // Move route layers to top in correct stacking order
      map.moveLayer(ROUTE_MASK_LAYER);
      if (map.getLayer(ROUTE_BUFFER_FILL)) map.moveLayer(ROUTE_BUFFER_FILL);
      if (map.getLayer(ROUTE_BUFFER_OUTLINE)) map.moveLayer(ROUTE_BUFFER_OUTLINE);
      if (map.getLayer(ROUTE_LINE_LAYER)) map.moveLayer(ROUTE_LINE_LAYER);
      if (map.getLayer(ROUTE_MARKERS_LAYER)) map.moveLayer(ROUTE_MARKERS_LAYER);

      // Push tile data layers that sit above the mask back below it
      const style = map.getStyle();
      if (!style?.layers) return;
      const maskIdx = style.layers.findIndex((l) => l.id === ROUTE_MASK_LAYER);
      if (maskIdx === -1) return;
      for (let i = maskIdx + 1; i < style.layers.length; i++) {
        const lid = style.layers[i].id;
        if (ROUTE_LAYER_IDS.has(lid)) continue;
        if (lid.startsWith("layer-")) {
          map.moveLayer(lid, ROUTE_MASK_LAYER);
        }
      }
    } catch { /* ignore */ }
  }, [map]);

  // ── Main effect: create layers once, then only setData() on changes ──
  useEffect(() => {
    if (!map) return;

    // Route cleared → clean up and exit
    if (!routeGeometry) {
      if (activeRef.current) cleanup();
      return;
    }

    // Build GeoJSON payloads
    const lineGeoJSON = { type: "Feature", geometry: routeGeometry };
    const bufferGeoJSON = bufferPolygon || EMPTY_FC;
    const maskGeoJSON = buildMaskGeoJSON(bufferPolygon) || EMPTY_FC;

    const markerFeatures = [];
    if (origin) {
      markerFeatures.push({
        type: "Feature",
        properties: { type: "origin", label: "Start" },
        geometry: { type: "Point", coordinates: [origin.lon, origin.lat] },
      });
    }
    if (destination) {
      markerFeatures.push({
        type: "Feature",
        properties: { type: "destination", label: "End" },
        geometry: { type: "Point", coordinates: [destination.lon, destination.lat] },
      });
    }
    const markersGeoJSON = { type: "FeatureCollection", features: markerFeatures };

    if (map.getSource(ROUTE_LINE_SRC)) {
      // ── Sources already exist → just swap data (no flicker) ──
      map.getSource(ROUTE_MASK_SRC).setData(maskGeoJSON);
      map.getSource(ROUTE_BUFFER_SRC).setData(bufferGeoJSON);
      map.getSource(ROUTE_LINE_SRC).setData(lineGeoJSON);
      map.getSource(ROUTE_MARKERS_SRC).setData(markersGeoJSON);
    } else {
      // ── First time → create sources + layers once ──
      map.addSource(ROUTE_MASK_SRC, { type: "geojson", data: maskGeoJSON });
      map.addSource(ROUTE_BUFFER_SRC, { type: "geojson", data: bufferGeoJSON });
      map.addSource(ROUTE_LINE_SRC, { type: "geojson", data: lineGeoJSON });
      map.addSource(ROUTE_MARKERS_SRC, { type: "geojson", data: markersGeoJSON });

      map.addLayer({
        id: ROUTE_MASK_LAYER,
        type: "fill",
        source: ROUTE_MASK_SRC,
        paint: { "fill-color": "#000000", "fill-opacity": 0.82 },
      });
      map.addLayer({
        id: ROUTE_BUFFER_FILL,
        type: "fill",
        source: ROUTE_BUFFER_SRC,
        paint: { "fill-color": "#1a73e8", "fill-opacity": 0.08 },
      });
      map.addLayer({
        id: ROUTE_BUFFER_OUTLINE,
        type: "line",
        source: ROUTE_BUFFER_SRC,
        paint: {
          "line-color": "#1a73e8",
          "line-width": 2.5,
          "line-opacity": 0.7,
          "line-dasharray": [4, 3],
        },
      });
      map.addLayer({
        id: ROUTE_LINE_LAYER,
        type: "line",
        source: ROUTE_LINE_SRC,
        paint: { "line-color": "#1565C0", "line-width": 5, "line-opacity": 0.85 },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      map.addLayer({
        id: ROUTE_MARKERS_LAYER,
        type: "circle",
        source: ROUTE_MARKERS_SRC,
        paint: {
          "circle-radius": 8,
          "circle-color": [
            "match", ["get", "type"],
            "origin", "#4CAF50",
            "destination", "#E53935",
            "#1a73e8",
          ],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 3,
        },
      });
    }

    activeRef.current = true;
    enforceLayerOrder();

    // Only fitBounds when the route itself changes (not on every buffer resize)
    const routeId = JSON.stringify(routeGeometry.coordinates[0]) +
      JSON.stringify(routeGeometry.coordinates[routeGeometry.coordinates.length - 1]);
    if (lastRouteRef.current !== routeId) {
      lastRouteRef.current = routeId;
      try {
        const boundsTarget = bufferPolygon || lineGeoJSON;
        const b = bbox(boundsTarget);
        map.fitBounds(
          [[b[0], b[1]], [b[2], b[3]]],
          { padding: 60, duration: 1200, pitch: 0, bearing: 0 }
        );
      } catch (err) {
        console.error("[useRouteHighlight] fitBounds error:", err);
      }
    }

    // NO cleanup return here — we never tear down layers between updates.
    // Cleanup only happens when routeGeometry becomes null (above) or on unmount (below).
  }, [map, routeGeometry, bufferPolygon, origin, destination, cleanup, enforceLayerOrder]);

  // ── Unmount-only cleanup ──
  useEffect(() => {
    return () => {
      if (activeRef.current) cleanup();
    };
  }, [cleanup]);

  // ── Re-enforce layer ordering when tile layers appear or map goes idle ──
  useEffect(() => {
    if (!map) return;
    const run = () => { if (activeRef.current) enforceLayerOrder(); };
    // idle: final pass after all rendering settles
    map.on("idle", run);
    // sourcedata: fires immediately when a new source/layer is added — catches
    // tile layers the moment LayerManager adds them, preventing any flash above the mask
    map.on("sourcedata", run);
    return () => {
      map.off("idle", run);
      map.off("sourcedata", run);
    };
  }, [map, enforceLayerOrder]);
}
