/**
 * LayerManager Component
 * Manages adding/removing vector tile layers on the map
 */

import { useEffect, useCallback, useRef } from "react";
import { Popup } from "maplibre-gl";
import { tilesApi } from "../../services/api";
import { LAYER_TYPES } from "../../constants/config";
import "./LayerPopup.css";

// Bihar state boundaries (approximate bounding box)
const BIHAR_BOUNDS = [83.3, 24.3, 88.3, 27.6]; // [minLng, minLat, maxLng, maxLat]

const LayerManager = ({ map, visibleLayers, onLayerLoad }) => {
  const popupRef = useRef(null);

  /**
   * Format feature properties for display in popup
   */
  const formatProperties = (properties) => {
    if (!properties) return "<p>No data available</p>";

    let html = '<div style="max-height: 300px; overflow-y: auto; font-family: Montserrat, sans-serif;">';
    html += '<table style="width: 100%; border-collapse: collapse;">';

    Object.entries(properties).forEach(([key, value]) => {
      // Skip internal properties
      if (key.startsWith("_") || key === "geometry") return;

      // Format key: convert snake_case to Title Case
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

      // Close existing popup
      if (popupRef.current) {
        popupRef.current.remove();
      }

      // Create popup content
      const popupContent = `
        <div style="min-width: 250px; max-width: 400px;">
          <h3 style="margin: 0 0 12px 0; padding-bottom: 8px; border-bottom: 2px solid #667eea; color: #333; font-size: 16px; font-family: Montserrat, sans-serif;">
            ${layerName}
          </h3>
          ${formatProperties(feature.properties)}
        </div>
      `;

      // Create and show popup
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
   * Add a vector tile layer to the map
   */
  const addTileLayer = useCallback(
    (layerConfig) => {
      if (!map || !map.isStyleLoaded || !map.isStyleLoaded()) return;
      if (!layerConfig.collection_name) return;

      const {
        collection_name,
        layer_type,
        layer: layerName,
        line_color,
        line_width,
        circle_color,
        fill_color,
        asset_icon_colour
      } = layerConfig;

      const sourceId = `source-${collection_name}`;
      const layerId = `layer-${collection_name}`;

      try {
        // Skip if already added
        if (map.getSource(sourceId)) {
          // Just show the layer
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, "visibility", "visible");
          }
          return;
        }
      } catch (error) {
        console.error("Error checking source:", error);
        return;
      }

      // Add vector tile source
      // Line layers: zoom 5-14, Point layers: zoom 0-14
      const minZoom = layer_type === "line" ? 5 : 0;

      map.addSource(sourceId, {
        type: "vector",
        tiles: [tilesApi.getTileUrl(collection_name, "{z}", "{x}", "{y}")],
        minzoom: minZoom,
        maxzoom: 14,
        bounds: BIHAR_BOUNDS, // Restrict tiles to Bihar state boundaries
      });

      // Configure layer style based on type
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
          return;
      }

      // Add layer to map
      try {
        map.addLayer(layerStyle);

        // Add click handler to show popup
        map.on("click", layerId, (e) => {
          handleLayerClick(e, layerName);
        });

        // Change cursor to pointer on hover
        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });

        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });

        console.log(`[LayerManager] Added layer: ${layerName} (${collection_name})`);

        if (onLayerLoad) {
          onLayerLoad(layerConfig);
        }
      } catch (error) {
        console.error(`[LayerManager] Error adding layer ${layerName}:`, error);
      }
    },
    [map, onLayerLoad, handleLayerClick]
  );

  /**
   * Remove a tile layer from the map
   */
  const removeTileLayer = useCallback(
    (collectionName) => {
      if (!map || !map.isStyleLoaded || !map.isStyleLoaded()) return;
      if (!collectionName) return;

      const layerId = `layer-${collectionName}`;

      try {
        // Just hide the layer instead of removing
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", "none");
          console.log(`[LayerManager] Hidden layer: ${collectionName}`);
        }
      } catch (error) {
        console.error(`[LayerManager] Error hiding layer ${collectionName}:`, error);
      }
    },
    [map]
  );

  /**
   * Update visible layers when visibleLayers changes
   */
  useEffect(() => {
    if (!map || !map.isStyleLoaded || !map.isStyleLoaded()) return;

    try {
      // Get all current layer IDs
      const style = map.getStyle();
      if (!style || !style.layers) return;

      const currentLayerIds = new Set(
        style.layers.map((layer) => layer.id)
      );

      // Get visible layer collection names
      const visibleCollectionNames = new Set(
        visibleLayers
          .filter((layer) => layer.collection_name)
          .map((layer) => layer.collection_name)
      );

      // Hide layers that should not be visible
      currentLayerIds.forEach((layerId) => {
        if (layerId.startsWith("layer-")) {
          const collectionName = layerId.replace("layer-", "");
          if (!visibleCollectionNames.has(collectionName)) {
            try {
              if (map.getLayer(layerId)) {
                map.setLayoutProperty(layerId, "visibility", "none");
              }
            } catch (error) {
              console.error(`Error hiding layer ${layerId}:`, error);
            }
          }
        }
      });

      // Add/show layers that should be visible
      visibleLayers.forEach((layer) => {
        if (layer.collection_name) {
          addTileLayer(layer);
        }
      });
    } catch (error) {
      console.error("[LayerManager] Error updating visible layers:", error);
    }
  }, [map, visibleLayers, addTileLayer]);

  /**
   * Cleanup popup on unmount
   */
  useEffect(() => {
    return () => {
      if (popupRef.current) {
        popupRef.current.remove();
      }
    };
  }, []);

  return null; // This is a logic-only component
};

export default LayerManager;
