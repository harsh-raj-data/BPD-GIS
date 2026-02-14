/**
 * LayerManager Component
 * Manages adding/removing vector tile layers on the map.
 *
 * Uses a ref to track desired visible layers and reconciles on both
 * state changes AND map "idle" events, so a single tap always works.
 */

import { useEffect, useCallback, useRef } from "react";
import { Popup } from "maplibre-gl";
import { tilesApi } from "../../services/api";
import { LAYER_TYPES } from "../../constants/config";
import "./LayerPopup.css";

// Bihar state boundaries (approximate bounding box)
const BIHAR_BOUNDS = [83.3, 24.3, 88.3, 27.6];

// Must match the IDs in useBoundaryHighlight.js
const BOUNDARY_MASK_LAYER = "boundary-mask-fill";

const LayerManager = ({ map, visibleLayers, onLayerLoad }) => {
  const popupRef = useRef(null);
  // Keep a ref of the latest visibleLayers so the idle handler always sees current state
  const visibleRef = useRef(visibleLayers);
  visibleRef.current = visibleLayers;

  /**
   * Format feature properties for display in popup
   */
  const formatProperties = (properties) => {
    if (!properties) return "<p>No data available</p>";

    let html = '<div style="max-height: 300px; overflow-y: auto; font-family: Montserrat, sans-serif;">';
    html += '<table style="width: 100%; border-collapse: collapse;">';

    Object.entries(properties).forEach(([key, value]) => {
      if (key.startsWith("_") || key === "geometry") return;

      const formattedKey = key
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

      html += `
        <tr style="border-bottom: 1px solid #e0e0e0;">
          <td style="padding: 8px; font-weight: 600; color: #333; vertical-align: top; min-width: 120px;">
            ${formattedKey}
          </td>
          <td style="padding: 8px; color: #666;">
            ${value !== null && value !== undefined ? value : "N/A"}
          </td>
        </tr>
      `;
    });

    html += "</table></div>";
    return html;
  };

  /**
   * Handle layer click to show popup
   */
  const handleLayerClick = useCallback(
    (e, layerName) => {
      if (!map || !e.features || e.features.length === 0) return;

      const feature = e.features[0];
      const coordinates = e.lngLat;

      if (popupRef.current) popupRef.current.remove();

      const popupContent = `
        <div style="min-width: 250px; max-width: 400px;">
          <h3 style="margin: 0 0 12px 0; padding-bottom: 8px; border-bottom: 2px solid #667eea; color: #333; font-size: 16px; font-family: Montserrat, sans-serif;">
            ${layerName}
          </h3>
          ${formatProperties(feature.properties)}
        </div>
      `;

      const popup = new Popup({
        closeButton: true,
        closeOnClick: false,
        maxWidth: "400px",
        className: "layer-info-popup",
      })
        .setLngLat(coordinates)
        .setHTML(popupContent)
        .addTo(map);

      popupRef.current = popup;
    },
    [map]
  );

  /**
   * Ensure a vector tile source + layer exists on the map for a given config.
   * Returns true if the layer is now on the map, false if it couldn't be added yet.
   */
  const ensureLayer = useCallback(
    (layerConfig) => {
      if (!map) return false;
      if (!layerConfig.collection_name) return false;

      const {
        collection_name,
        layer_type,
        layer: layerName,
        line_color,
        line_width,
        circle_color,
        fill_color,
        asset_icon_colour,
      } = layerConfig;

      const sourceId = `source-${collection_name}`;
      const layerId = `layer-${collection_name}`;

      try {
        // Source already exists → just make visible
        if (map.getSource(sourceId)) {
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, "visibility", "visible");
          }
          return true;
        }

        // Need to add source + layer — only possible when style is ready
        if (!map.isStyleLoaded()) return false;

        const minZoom = layer_type === "line" ? 5 : 0;

        map.addSource(sourceId, {
          type: "vector",
          tiles: [tilesApi.getTileUrl(collection_name, "{z}", "{x}", "{y}")],
          minzoom: minZoom,
          maxzoom: 14,
          bounds: BIHAR_BOUNDS,
        });

        let layerStyle = {
          id: layerId,
          source: sourceId,
          "source-layer": collection_name,
        };

        switch (layer_type) {
          case LAYER_TYPES.LINE:
            layerStyle = {
              ...layerStyle,
              type: "line",
              paint: {
                "line-color": line_color || asset_icon_colour || "#FF5722",
                "line-width": line_width || 2,
                "line-opacity": 0.8,
              },
            };
            break;
          case LAYER_TYPES.CIRCLE:
            layerStyle = {
              ...layerStyle,
              type: "circle",
              paint: {
                "circle-radius": 6,
                "circle-color": circle_color || asset_icon_colour || "#2196F3",
                "circle-stroke-width": 2,
                "circle-stroke-color": "#FFFFFF",
                "circle-opacity": 0.8,
              },
            };
            break;
          case LAYER_TYPES.FILL:
            layerStyle = {
              ...layerStyle,
              type: "fill",
              paint: {
                "fill-color": fill_color || asset_icon_colour || "#4CAF50",
                "fill-opacity": 0.5,
              },
            };
            break;
          default:
            console.warn(`Unknown layer type: ${layer_type}`);
            return false;
        }

        // Insert BELOW boundary mask so layers are clipped to selected area.
        // If no mask exists (no filter active), beforeId is undefined → layer goes on top.
        let beforeId;
        try {
          if (map.getLayer(BOUNDARY_MASK_LAYER)) {
            beforeId = BOUNDARY_MASK_LAYER;
          }
        } catch { /* ignore */ }

        map.addLayer(layerStyle, beforeId);

        // Interaction handlers
        map.on("click", layerId, (e) => handleLayerClick(e, layerName));
        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });

        console.log(`[LayerManager] Added layer: ${layerName} (${collection_name})`);
        if (onLayerLoad) onLayerLoad(layerConfig);
        return true;
      } catch (error) {
        console.error(`[LayerManager] Error with layer ${layerConfig.layer}:`, error);
        return false;
      }
    },
    [map, onLayerLoad, handleLayerClick]
  );

  /**
   * Reconcile: show desired layers, hide the rest.
   * Returns true if all desired layers are now on the map.
   */
  const reconcile = useCallback(() => {
    if (!map) return true;

    const desired = visibleRef.current;
    const desiredNames = new Set(
      desired.filter((l) => l.collection_name).map((l) => l.collection_name)
    );

    // Hide layers that should not be visible
    try {
      const style = map.getStyle();
      if (style?.layers) {
        for (const layer of style.layers) {
          if (layer.id.startsWith("layer-")) {
            const cn = layer.id.replace("layer-", "");
            if (!desiredNames.has(cn)) {
              map.setLayoutProperty(layer.id, "visibility", "none");
            }
          }
        }
      }
    } catch { /* style not ready yet, ok */ }

    // Show / add desired layers
    let allDone = true;
    for (const layer of desired) {
      if (layer.collection_name) {
        if (!ensureLayer(layer)) allDone = false;
      }
    }
    return allDone;
  }, [map, ensureLayer]);

  /**
   * Run reconcile whenever visibleLayers changes.
   * If some layers couldn't be added (style busy), the idle handler will retry.
   */
  useEffect(() => {
    reconcile();
  }, [visibleLayers, reconcile]);

  /**
   * Also reconcile on every map "idle" — catches deferred adds when style was busy.
   */
  useEffect(() => {
    if (!map) return;
    const onIdle = () => reconcile();
    map.on("idle", onIdle);
    return () => map.off("idle", onIdle);
  }, [map, reconcile]);

  /** Cleanup popup on unmount */
  useEffect(() => {
    return () => {
      if (popupRef.current) popupRef.current.remove();
    };
  }, []);

  return null;
};

export default LayerManager;
