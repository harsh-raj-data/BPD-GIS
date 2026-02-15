/**
 * DistrictMiniMap — renders a small MapLibre map showing a single district
 * boundary on Google satellite tiles, with optional vector tile layers.
 * Supports click-to-inspect popups on tile features.
 */

import React, { useEffect, useRef } from "react";
import maplibregl, { Popup, NavigationControl } from "maplibre-gl";
import { bbox } from "@turf/turf";
import { tilesApi } from "../../services/api";
import { LAYER_TYPES } from "../../constants/config";
import { buildPopupHtml } from "../../utils/popupUtils";
import AnganwadiIcon from "../../assets/LOGO/Anganwadi.png";
import "../Map/LayerPopup.css";

const MINI_STYLE = {
  version: 8,
  sources: {
    "google-satellite": {
      type: "raster",
      tiles: [
        "https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
        "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
      ],
      tileSize: 256,
    },
  },
  layers: [
    { id: "satellite", type: "raster", source: "google-satellite", minzoom: 0, maxzoom: 18 },
  ],
};

const BIHAR_BOUNDS = [83.3, 24.3, 88.3, 27.6];
const WORLD_RING = [[-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90]];
const AWC_ICON_ID = "anganwadi-icon";

/**
 * Load the Anganwadi icon into the map sprite using HTMLImageElement.
 */
function loadIcon(map, callback) {
  if (map.hasImage(AWC_ICON_ID)) {
    if (callback) callback();
    return;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      if (!map.hasImage(AWC_ICON_ID)) {
        map.addImage(AWC_ICON_ID, img);
      }
    } catch (e) { /* ignore */ }
    if (callback) callback();
  };
  img.onerror = () => { if (callback) callback(); };
  img.src = AnganwadiIcon;
}

/**
 * Add a vector tile layer to a mini map instance.
 * Returns the layerId so we can attach click handlers.
 */
function addTileLayer(map, layerConfig) {
  const { collection_name, layer_type, line_color, line_width, asset_icon_colour } = layerConfig;
  const sourceId = `src-${collection_name}`;
  const layerId = `lyr-${collection_name}`;

  if (map.getSource(sourceId)) return layerId;

  map.addSource(sourceId, {
    type: "vector",
    tiles: [tilesApi.getTileUrl(collection_name, "{z}", "{x}", "{y}")],
    minzoom: layer_type === "line" ? 5 : 0,
    maxzoom: 14,
    bounds: BIHAR_BOUNDS,
  });

  let style = { id: layerId, source: sourceId, "source-layer": collection_name };

  if (layer_type === LAYER_TYPES.LINE) {
    style = {
      ...style,
      type: "line",
      paint: {
        "line-color": line_color || asset_icon_colour || "#FF5722",
        "line-width": [
          "interpolate", ["linear"], ["zoom"],
          5, (line_width || 2) * 1.2,
          8, (line_width || 2) * 1.8,
          10, (line_width || 2) * 2.5,
          13, (line_width || 2) * 3.5,
        ],
        "line-opacity": 0.85,
      },
    };
  } else if (layer_type === LAYER_TYPES.CIRCLE) {
    if (map.hasImage(AWC_ICON_ID)) {
      style = {
        ...style,
        type: "symbol",
        layout: {
          "icon-image": AWC_ICON_ID,
          "icon-size": 0.25,
          "icon-allow-overlap": false,
          "icon-ignore-placement": false,
          "icon-padding": 1,
        },
      };
    } else {
      loadIcon(map, () => addTileLayer(map, layerConfig));
      return layerId;
    }
  } else {
    return layerId;
  }

  const beforeId = map.getLayer("mask-fill") ? "mask-fill" : undefined;
  map.addLayer(style, beforeId);
  return layerId;
}

/**
 * Attach click + cursor handlers for a tile layer on a mini map.
 */
function attachLayerHandlers(map, layerId, layerName, popupRef) {
  // Avoid duplicate handlers
  if (map._miniHandlers && map._miniHandlers.has(layerId)) return;

  const onClick = (e) => {
    if (!e.features || e.features.length === 0) return;
    const feature = e.features[0];

    if (popupRef.current) popupRef.current.remove();

    const popup = new Popup({
      closeButton: true,
      closeOnClick: false,
      maxWidth: "380px",
      className: "layer-info-popup",
    })
      .setLngLat(e.lngLat)
      .setHTML(buildPopupHtml(layerName, feature.properties))
      .addTo(map);

    popupRef.current = popup;
  };

  const onEnter = () => { map.getCanvas().style.cursor = "pointer"; };
  const onLeave = () => { map.getCanvas().style.cursor = ""; };

  map.on("click", layerId, onClick);
  map.on("mouseenter", layerId, onEnter);
  map.on("mouseleave", layerId, onLeave);

  if (!map._miniHandlers) map._miniHandlers = new Map();
  map._miniHandlers.set(layerId, { onClick, onEnter, onLeave });
}

const DistrictMiniMap = ({ boundary, color, visibleLayers }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const loadedRef = useRef(false);
  const popupRef = useRef(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || !boundary) return;

    if (popupRef.current) {
      popupRef.current.remove();
      popupRef.current = null;
    }
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    loadedRef.current = false;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MINI_STYLE,
      center: [85.1, 25.6],
      zoom: 6,
      interactive: true,
      attributionControl: false,
      renderWorldCopies: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchZoomRotate: true,
    });

    // Compact nav control (zoom only)
    map.addControl(
      new NavigationControl({ showCompass: false, showZoom: true }),
      "top-right"
    );

    mapRef.current = map;

    map.on("load", () => {
      if (!mapRef.current) return;

      loadIcon(map);

      const geom = boundary.geometry;
      let holes = [];
      if (geom.type === "Polygon") holes = geom.coordinates;
      else if (geom.type === "MultiPolygon") holes = geom.coordinates.flat(1);

      // Inverse mask
      map.addSource("mask", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "Polygon", coordinates: [WORLD_RING, ...holes] } },
      });
      map.addLayer({ id: "mask-fill", type: "fill", source: "mask", paint: { "fill-color": "#0d1117", "fill-opacity": 1 } });

      // Outline
      map.addSource("outline", { type: "geojson", data: { type: "FeatureCollection", features: [boundary] } });
      map.addLayer({ id: "outline-line", type: "line", source: "outline", paint: { "line-color": color || "#1a73e8", "line-width": 2.5, "line-opacity": 0.95 } });

      // Fit bounds
      try {
        const b = bbox(boundary);
        map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 20, duration: 0 });
      } catch (e) { /* ignore */ }

      loadedRef.current = true;

      // Add any layers that are already visible
      if (visibleLayers) {
        for (const lc of visibleLayers) {
          if (lc.collection_name) {
            const layerId = addTileLayer(map, lc);
            if (layerId) attachLayerHandlers(map, layerId, lc.layer, popupRef);
          }
        }
      }
    });

    return () => {
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      loadedRef.current = false;
    };
  }, [boundary, color]);

  // Update layers when visibleLayers changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    const desiredNames = new Set((visibleLayers || []).filter((l) => l.collection_name).map((l) => l.collection_name));

    // Hide/show existing layers
    try {
      const style = map.getStyle();
      if (style?.layers) {
        for (const layer of style.layers) {
          if (layer.id.startsWith("lyr-")) {
            const cn = layer.id.replace("lyr-", "");
            map.setLayoutProperty(layer.id, "visibility", desiredNames.has(cn) ? "visible" : "none");
          }
        }
      }
    } catch { /* style not ready */ }

    // Add new layers + attach handlers
    for (const lc of (visibleLayers || [])) {
      if (lc.collection_name) {
        const layerId = addTileLayer(map, lc);
        if (layerId) attachLayerHandlers(map, layerId, lc.layer, popupRef);
      }
    }
  }, [visibleLayers]);

  return <div ref={containerRef} className="cp-minimap" />;
};

export default React.memo(DistrictMiniMap);
