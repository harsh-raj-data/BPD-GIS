/**
 * useBoundaryHighlight — draws an inverse mask over the map to dim everything
 * outside the selected boundary polygon, draws a blue outline around it,
 * and zooms to fit. When cleared, removes the highlight.
 *
 * Uses the same technique as the Bihar mask in useMapInstance.js:
 * a Polygon with the world as outer ring and the boundary as a hole.
 */

import { useEffect, useCallback, useRef } from "react";
import { bbox } from "@turf/turf";

const MASK_SOURCE = "boundary-mask-src";
const MASK_LAYER = "boundary-mask-fill";
const OUTLINE_SOURCE = "boundary-outline-src";
const OUTLINE_LAYER = "boundary-outline-line";

const WORLD_RING = [
  [-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90],
];

const BIHAR_VIEW = { center: [85.116776, 25.59947], zoom: 7, pitch: 0, bearing: 0 };

export function useBoundaryHighlight(map, selectedBoundary) {
  const activeRef = useRef(false);

  /** Remove all highlight layers/sources */
  const cleanup = useCallback(() => {
    if (!map) return;
    try {
      if (map.getLayer(MASK_LAYER)) map.removeLayer(MASK_LAYER);
      if (map.getLayer(OUTLINE_LAYER)) map.removeLayer(OUTLINE_LAYER);
      if (map.getSource(MASK_SOURCE)) map.removeSource(MASK_SOURCE);
      if (map.getSource(OUTLINE_SOURCE)) map.removeSource(OUTLINE_SOURCE);
    } catch { /* map may be disposed */ }
    activeRef.current = false;
  }, [map]);

  /** Ensure mask + outline sit above all tile data layers */
  const moveToTop = useCallback(() => {
    if (!map) return;
    try {
      if (!map.getLayer(MASK_LAYER)) return;

      // Move mask to the very top
      map.moveLayer(MASK_LAYER);
      // Move outline above the mask
      if (map.getLayer(OUTLINE_LAYER)) {
        map.moveLayer(OUTLINE_LAYER);
      }

      // Move any tile data layers (layer-*) that sit above the mask back below it
      const style = map.getStyle();
      if (!style?.layers) return;
      const maskIdx = style.layers.findIndex((l) => l.id === MASK_LAYER);
      for (let i = maskIdx + 1; i < style.layers.length; i++) {
        const lid = style.layers[i].id;
        if (lid === OUTLINE_LAYER) continue; // outline stays above
        if (lid.startsWith("layer-")) {
          map.moveLayer(lid, MASK_LAYER); // move below mask
        }
      }
    } catch { /* ignore */ }
  }, [map]);

  useEffect(() => {
    if (!map) return;

    // ── No boundary → remove highlight, go back to Bihar view ──
    if (!selectedBoundary) {
      if (activeRef.current) {
        cleanup();
        map.flyTo({ ...BIHAR_VIEW, duration: 1200 });
      }
      return;
    }

    // ── Build mask GeoJSON: world ring with boundary as hole ──
    const geom = selectedBoundary.geometry;
    let holes;
    if (geom.type === "Polygon") {
      holes = geom.coordinates;            // [[ring], ...]
    } else if (geom.type === "MultiPolygon") {
      // Flatten all rings from all polygons into holes
      holes = geom.coordinates.flat(1);    // [[ring], [ring], ...]
    } else {
      return; // unsupported type
    }

    const maskGeoJSON = {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [WORLD_RING, ...holes],
      },
    };

    const outlineGeoJSON = {
      type: "FeatureCollection",
      features: [selectedBoundary],
    };

    // ── Add or update sources + layers ──
    if (map.getSource(MASK_SOURCE)) {
      map.getSource(MASK_SOURCE).setData(maskGeoJSON);
      map.getSource(OUTLINE_SOURCE).setData(outlineGeoJSON);
    } else {
      map.addSource(MASK_SOURCE, { type: "geojson", data: maskGeoJSON });
      map.addLayer({
        id: MASK_LAYER,
        type: "fill",
        source: MASK_SOURCE,
        paint: { "fill-color": "#000000", "fill-opacity": 0.85 },
      });

      map.addSource(OUTLINE_SOURCE, { type: "geojson", data: outlineGeoJSON });
      map.addLayer({
        id: OUTLINE_LAYER,
        type: "line",
        source: OUTLINE_SOURCE,
        paint: { "line-color": "#1a73e8", "line-width": 3, "line-opacity": 0.9 },
      });
    }

    moveToTop();
    activeRef.current = true;

    // ── Zoom to boundary ──
    try {
      const b = bbox(selectedBoundary);
      map.fitBounds([[b[0], b[1]], [b[2], b[3]]], {
        padding: 50, duration: 1200, pitch: 0, bearing: 0,
      });
    } catch (err) {
      console.error("[useBoundaryHighlight] fitBounds error:", err);
    }

    return () => cleanup();
  }, [map, selectedBoundary, cleanup, moveToTop]);

  // Also move mask to top whenever the map style changes (new layers added)
  useEffect(() => {
    if (!map) return;
    const onIdle = () => { if (activeRef.current) moveToTop(); };
    map.on("idle", onIdle);
    return () => map.off("idle", onIdle);
  }, [map, moveToTop]);
}
