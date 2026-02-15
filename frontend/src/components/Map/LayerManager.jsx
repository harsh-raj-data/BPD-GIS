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
import { buildPopupHtml } from "../../utils/popupUtils";
import AnganwadiIcon from "../../assets/LOGO/Anganwadi.png";
import "./LayerPopup.css";

// Bihar state boundaries (approximate bounding box)
const BIHAR_BOUNDS = [83.3, 24.3, 88.3, 27.6];

// Must match the IDs in useBoundaryHighlight.js
const BOUNDARY_MASK_LAYER = "boundary-mask-fill";

// Icon id used for Anganwadi symbol layer
const AWC_ICON_ID = "anganwadi-icon";

const LayerManager = ({ map, visibleLayers, onLayerLoad }) => {
  const popupRef = useRef(null);
  // Keep a ref of the latest visibleLayers so the idle handler always sees current state
  const visibleRef = useRef(visibleLayers);
  visibleRef.current = visibleLayers;
  // Track event handlers for cleanup
  const handlersRef = useRef(new Map());
  // Track whether the AWC icon has been loaded into the map sprite
  const iconLoadedRef = useRef(false);

  /**
   * Pre-load the Anganwadi icon into the map sprite using HTMLImageElement.
   * (CRA inlines small PNGs as data URLs which map.loadImage can't fetch.)
   */
  useEffect(() => {
    if (!map) return;

    const doLoad = () => {
      if (iconLoadedRef.current || map.hasImage(AWC_ICON_ID)) {
        iconLoadedRef.current = true;
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          if (!map.hasImage(AWC_ICON_ID)) {
            map.addImage(AWC_ICON_ID, img);
          }
          iconLoadedRef.current = true;
        } catch (e) {
          console.error("[LayerManager] addImage error:", e);
        }
      };
      img.onerror = (e) => console.error("[LayerManager] Icon load failed:", e);
      img.src = AnganwadiIcon;
    };

    if (map.isStyleLoaded()) {
      doLoad();
    } else {
      map.once("load", doLoad);
    }
  }, [map]);

  /**
   * Handle layer click to show popup
   */
  const handleLayerClick = useCallback(
    (e, layerName) => {
      if (!map || !e.features || e.features.length === 0) return;

      const feature = e.features[0];
      const coordinates = e.lngLat;

      if (popupRef.current) popupRef.current.remove();

      const popupContent = buildPopupHtml(layerName, feature.properties);

      const popup = new Popup({
        closeButton: true,
        closeOnClick: false,
        maxWidth: "420px",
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
   * Remove event handlers for a specific layer
   */
  const removeLayerHandlers = useCallback((layerId) => {
    if (!map) return;
    const handlers = handlersRef.current.get(layerId);
    if (handlers) {
      map.off("click", layerId, handlers.click);
      map.off("mouseenter", layerId, handlers.mouseenter);
      map.off("mouseleave", layerId, handlers.mouseleave);
      handlersRef.current.delete(layerId);
    }
  }, [map]);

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
        fill_color,
        asset_icon_colour,
      } = layerConfig;

      const sourceId = `source-${collection_name}`;
      const layerId = `layer-${collection_name}`;

      try {
        // Source already exists -> just make visible (if layer exists)
        if (map.getSource(sourceId)) {
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, "visibility", "visible");
            return true;
          }
          // Source exists but layer doesn't yet (icon may have been loading) — fall through
        }

        // Need style to be ready
        if (!map.isStyleLoaded()) return false;

        // Add source if it doesn't exist
        if (!map.getSource(sourceId)) {
          const minZoom = layer_type === "line" ? 5 : 0;
          map.addSource(sourceId, {
            type: "vector",
            tiles: [tilesApi.getTileUrl(collection_name, "{z}", "{x}", "{y}")],
            minzoom: minZoom,
            maxzoom: 14,
            bounds: BIHAR_BOUNDS,
          });
        }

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
            break;
          case LAYER_TYPES.CIRCLE: {
            // Use Anganwadi icon as symbol layer
            if (map.hasImage(AWC_ICON_ID)) {
              layerStyle = {
                ...layerStyle,
                type: "symbol",
                layout: {
                  "icon-image": AWC_ICON_ID,
                  "icon-size": 0.3,
                  "icon-allow-overlap": false,
                  "icon-ignore-placement": false,
                  "icon-padding": 2,
                },
              };
            } else {
              // Icon not loaded yet — load via HTMLImageElement, then add layer
              const iconImg = new Image();
              iconImg.crossOrigin = "anonymous";
              iconImg.onload = () => {
                try {
                  if (!map.hasImage(AWC_ICON_ID)) {
                    map.addImage(AWC_ICON_ID, iconImg);
                  }
                  iconLoadedRef.current = true;
                  if (map.getLayer(layerId)) return;

                  let beforeId;
                  try { if (map.getLayer(BOUNDARY_MASK_LAYER)) beforeId = BOUNDARY_MASK_LAYER; } catch {}

                  map.addLayer({
                    id: layerId,
                    source: sourceId,
                    "source-layer": collection_name,
                    type: "symbol",
                    layout: {
                      "icon-image": AWC_ICON_ID,
                      "icon-size": 0.3,
                      "icon-allow-overlap": false,
                      "icon-ignore-placement": false,
                      "icon-padding": 2,
                    },
                  }, beforeId);

                  const ch = (e) => handleLayerClick(e, layerName);
                  const meh = () => { map.getCanvas().style.cursor = "pointer"; };
                  const mlh = () => { map.getCanvas().style.cursor = ""; };
                  map.on("click", layerId, ch);
                  map.on("mouseenter", layerId, meh);
                  map.on("mouseleave", layerId, mlh);
                  handlersRef.current.set(layerId, { click: ch, mouseenter: meh, mouseleave: mlh });
                } catch (e) { console.error("[LayerManager] Error adding icon layer:", e); }
              };
              iconImg.src = AnganwadiIcon;
              return true;
            }
            break;
          }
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
        let beforeId;
        try {
          if (map.getLayer(BOUNDARY_MASK_LAYER)) {
            beforeId = BOUNDARY_MASK_LAYER;
          }
        } catch { /* ignore */ }

        map.addLayer(layerStyle, beforeId);

        // Store handlers for proper cleanup later
        const clickHandler = (e) => handleLayerClick(e, layerName);
        const mouseenterHandler = () => { map.getCanvas().style.cursor = "pointer"; };
        const mouseleaveHandler = () => { map.getCanvas().style.cursor = ""; };

        map.on("click", layerId, clickHandler);
        map.on("mouseenter", layerId, mouseenterHandler);
        map.on("mouseleave", layerId, mouseleaveHandler);

        handlersRef.current.set(layerId, {
          click: clickHandler,
          mouseenter: mouseenterHandler,
          mouseleave: mouseleaveHandler,
        });

        if (onLayerLoad) onLayerLoad(layerConfig);
        return true;
      } catch (error) {
        console.error(`[LayerManager] Error with layer ${layerConfig.layer}:`, error);
        return false;
      }
    },
    [map, onLayerLoad, handleLayerClick, removeLayerHandlers]
  );

  /**
   * Reconcile: show desired layers, hide the rest.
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
   */
  useEffect(() => {
    reconcile();
  }, [visibleLayers, reconcile]);

  /**
   * Also reconcile on every map "idle" -- catches deferred adds when style was busy.
   */
  useEffect(() => {
    if (!map) return;
    const onIdle = () => reconcile();
    map.on("idle", onIdle);
    return () => map.off("idle", onIdle);
  }, [map, reconcile]);

  /** Cleanup popup and all event handlers on unmount */
  useEffect(() => {
    return () => {
      if (popupRef.current) popupRef.current.remove();
      // Remove all registered event handlers
      handlersRef.current.forEach((handlers, layerId) => {
        try {
          if (map) {
            map.off("click", layerId, handlers.click);
            map.off("mouseenter", layerId, handlers.mouseenter);
            map.off("mouseleave", layerId, handlers.mouseleave);
          }
        } catch { /* map may be disposed */ }
      });
      handlersRef.current.clear();
    };
  }, [map]);

  return null;
};

export default LayerManager;
