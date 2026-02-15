/**
 * useComparisonHighlight — draws inverse mask with multiple holes (one per
 * district) and separate colored outlines for each selected district.
 *
 * Follows the same pattern as useBoundaryHighlight.js but handles N districts.
 */

import { useEffect, useCallback, useRef } from "react";
import { bbox } from "@turf/turf";

const MASK_SOURCE = "compare-mask-src";
const MASK_LAYER = "compare-mask-fill";
const OUTLINE_PREFIX = "compare-outline";

const WORLD_RING = [
  [-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90],
];

const BIHAR_VIEW = { center: [85.116776, 25.59947], zoom: 7, pitch: 0, bearing: 0 };

/**
 * @param {object} map - MapLibre map instance
 * @param {Array} boundaries - GeoJSON Feature array (one per district)
 * @param {Array} selectedDistricts - [{name, color}, ...] from useDistrictComparison
 */
export function useComparisonHighlight(map, boundaries, selectedDistricts) {
  const activeRef = useRef(false);
  const prevCountRef = useRef(0);

  /** Remove all comparison layers/sources */
  const cleanup = useCallback(() => {
    if (!map) return;
    try {
      // Remove mask
      if (map.getLayer(MASK_LAYER)) map.removeLayer(MASK_LAYER);
      if (map.getSource(MASK_SOURCE)) map.removeSource(MASK_SOURCE);

      // Remove outline layers (up to 3)
      for (let i = 0; i < 4; i++) {
        const layerId = `${OUTLINE_PREFIX}-${i}`;
        const sourceId = `${OUTLINE_PREFIX}-src-${i}`;
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      }
    } catch { /* map disposed */ }
    activeRef.current = false;
    prevCountRef.current = 0;
  }, [map]);

  /** Move comparison layers to top of style */
  const moveToTop = useCallback(() => {
    if (!map || !activeRef.current) return;
    try {
      if (map.getLayer(MASK_LAYER)) map.moveLayer(MASK_LAYER);
      for (let i = 0; i < prevCountRef.current; i++) {
        const layerId = `${OUTLINE_PREFIX}-${i}`;
        if (map.getLayer(layerId)) map.moveLayer(layerId);
      }

      // Push tile data layers below the mask
      const style = map.getStyle();
      if (!style?.layers) return;
      const maskIdx = style.layers.findIndex((l) => l.id === MASK_LAYER);
      for (let i = maskIdx + 1; i < style.layers.length; i++) {
        const lid = style.layers[i].id;
        if (lid.startsWith(OUTLINE_PREFIX)) continue;
        if (lid.startsWith("layer-")) {
          map.moveLayer(lid, MASK_LAYER);
        }
      }
    } catch { /* ignore */ }
  }, [map]);

  useEffect(() => {
    if (!map) return;

    // No boundaries -> clear
    if (!boundaries || boundaries.length === 0) {
      if (activeRef.current) {
        cleanup();
        map.flyTo({ ...BIHAR_VIEW, duration: 1200 });
      }
      return;
    }

    // Build holes from all selected district geometries
    const holes = [];
    for (const feature of boundaries) {
      const geom = feature.geometry;
      if (geom.type === "Polygon") {
        holes.push(...geom.coordinates);
      } else if (geom.type === "MultiPolygon") {
        holes.push(...geom.coordinates.flat(1));
      }
    }

    if (holes.length === 0) return;

    const maskGeoJSON = {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [WORLD_RING, ...holes],
      },
    };

    // Clean up old outline layers if count changed
    if (prevCountRef.current !== boundaries.length) {
      for (let i = 0; i < 4; i++) {
        const layerId = `${OUTLINE_PREFIX}-${i}`;
        const sourceId = `${OUTLINE_PREFIX}-src-${i}`;
        try {
          if (map.getLayer(layerId)) map.removeLayer(layerId);
          if (map.getSource(sourceId)) map.removeSource(sourceId);
        } catch { /* ignore */ }
      }
    }

    // Add or update mask
    if (map.getSource(MASK_SOURCE)) {
      map.getSource(MASK_SOURCE).setData(maskGeoJSON);
    } else {
      map.addSource(MASK_SOURCE, { type: "geojson", data: maskGeoJSON });
      map.addLayer({
        id: MASK_LAYER,
        type: "fill",
        source: MASK_SOURCE,
        paint: { "fill-color": "#000000", "fill-opacity": 0.85 },
      });
    }

    // Add or update per-district outlines with assigned colors
    for (let i = 0; i < boundaries.length; i++) {
      const feature = boundaries[i];
      const district = selectedDistricts[i];
      const color = district?.color || "#1a73e8";
      const sourceId = `${OUTLINE_PREFIX}-src-${i}`;
      const layerId = `${OUTLINE_PREFIX}-${i}`;

      const outlineGeoJSON = {
        type: "FeatureCollection",
        features: [feature],
      };

      if (map.getSource(sourceId)) {
        map.getSource(sourceId).setData(outlineGeoJSON);
        map.setPaintProperty(layerId, "line-color", color);
      } else {
        map.addSource(sourceId, { type: "geojson", data: outlineGeoJSON });
        map.addLayer({
          id: layerId,
          type: "line",
          source: sourceId,
          paint: { "line-color": color, "line-width": 3, "line-opacity": 0.9 },
        });
      }
    }

    prevCountRef.current = boundaries.length;
    activeRef.current = true;

    moveToTop();

    // Fit bounds to all selected districts
    try {
      const allFeatures = {
        type: "FeatureCollection",
        features: boundaries,
      };
      const b = bbox(allFeatures);
      map.fitBounds([[b[0], b[1]], [b[2], b[3]]], {
        padding: 50, duration: 1200, pitch: 0, bearing: 0,
      });
    } catch (err) {
      console.error("[useComparisonHighlight] fitBounds error:", err);
    }

    return () => cleanup();
  }, [map, boundaries, selectedDistricts, cleanup, moveToTop]);

  // Move layers to top on idle (when new tile layers appear)
  useEffect(() => {
    if (!map) return;
    const onIdle = () => { if (activeRef.current) moveToTop(); };
    map.on("idle", onIdle);
    return () => map.off("idle", onIdle);
  }, [map, moveToTop]);
}
