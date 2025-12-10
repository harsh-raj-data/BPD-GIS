/**
 * LayerManager Component
 * Manages adding/removing vector tile layers on the map
 */

import { useEffect, useCallback } from "react";
import { tilesApi } from "../../services/api";
import { LAYER_TYPES } from "../../constants/config";

const LayerManager = ({ map, visibleLayers, onLayerLoad }) => {
  /**
   * Add a vector tile layer to the map
   */
  const addTileLayer = useCallback(
    (layerConfig) => {
      if (!map || !layerConfig.collection_name) return;

      const { collection_name, layer_type, layer: layerName } = layerConfig;
      const sourceId = `source-${collection_name}`;
      const layerId = `layer-${collection_name}`;

      // Skip if already added
      if (map.getSource(sourceId)) {
        // Just show the layer
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", "visible");
        }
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
              "line-color": "#FF5722",
              "line-width": 2,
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
              "circle-color": "#2196F3",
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
              "fill-color": "#4CAF50",
              "fill-opacity": 0.5,
            },
          };
          break;

        default:
          console.warn(`Unknown layer type: ${layer_type}`);
          return;
      }

      // Add layer to map
      map.addLayer(layerStyle);

      console.log(`[LayerManager] Added layer: ${layerName} (${collection_name})`);

      if (onLayerLoad) {
        onLayerLoad(layerConfig);
      }
    },
    [map, onLayerLoad]
  );

  /**
   * Remove a tile layer from the map
   */
  const removeTileLayer = useCallback(
    (collectionName) => {
      if (!map || !collectionName) return;

      const layerId = `layer-${collectionName}`;

      // Just hide the layer instead of removing
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, "visibility", "none");
        console.log(`[LayerManager] Hidden layer: ${collectionName}`);
      }
    },
    [map]
  );

  /**
   * Update visible layers when visibleLayers changes
   */
  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;

    // Get all current layer IDs
    const currentLayerIds = new Set(
      map.getStyle().layers.map((layer) => layer.id)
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
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, "visibility", "none");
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
  }, [map, visibleLayers, addTileLayer]);

  return null; // This is a logic-only component
};

export default LayerManager;
