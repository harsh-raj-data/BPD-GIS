/**
 * Custom hook for MapLibre GL map instance management
 */

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { MAP_CONFIG } from "../constants/config";
import biharJson from "../components/bihar.json";

// World bounds for inverse mask
const worldBounds = [
  [-180, -90],
  [180, -90],
  [180, 90],
  [-180, 90],
  [-180, -90],
];

export const useMapInstance = (containerRef, options = {}) => {
  const [map, setMap] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapInstanceRef.current) return;

    // Track timers for cleanup
    const timers = [];

    // Initialize MapLibre GL map
    const mapInstance = new maplibregl.Map({
      container: containerRef.current,
      style: options.style || MAP_CONFIG.style,
      center: options.center || MAP_CONFIG.center,
      zoom: options.zoom || MAP_CONFIG.zoom,
      minZoom: options.minZoom || MAP_CONFIG.minZoom,
      maxZoom: options.maxZoom || MAP_CONFIG.maxZoom,
      pitch: options.pitch || 0,
      bearing: options.bearing || 0,
      antialias: true,
      renderWorldCopies: false,
      attributionControl: false,
    });

    // Add attribution control
    mapInstance.addControl(
      new maplibregl.AttributionControl({
        customAttribution: "Google Maps",
      }),
      "bottom-right"
    );

    // Add navigation controls
    mapInstance.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
      }),
      "top-right"
    );

    // Add scale control
    mapInstance.addControl(
      new maplibregl.ScaleControl({
        maxWidth: 100,
        unit: "metric",
      }),
      "bottom-left"
    );

    // Configure globe projection and effects on style load
    const onStyleLoad = () => {
      try {
        mapInstance.setProjection({ type: "globe" });

        if (!mapInstance.getLayer("background-fill")) {
          const style = mapInstance.getStyle();
          if (style && style.layers && style.layers.length > 0) {
            mapInstance.addLayer(
              {
                id: "background-fill",
                type: "background",
                paint: { "background-color": "#040818" },
              },
              style.layers[0].id
            );
          }
        }

        if (typeof mapInstance.setFog === "function") {
          mapInstance.setFog({
            color: "rgba(2, 5, 20, 0.8)",
            "high-color": "rgba(10, 20, 60, 0.6)",
            "horizon-blend": 0.04,
            "space-color": "rgb(4, 8, 24)",
            "star-intensity": 2.5,
          });
        }
      } catch (error) {
        console.error("[Map] Error in style.load:", error);
      }
    };

    // Wait for map to load
    const onLoad = () => {
      // Animate to Bihar region with 3D tilt
      const flyTimer = setTimeout(() => {
        if (!mapInstanceRef.current) return;
        mapInstance.flyTo({
          center: [85.116776, 25.59947],
          zoom: 8,
          pitch: 45,
          bearing: 30,
          duration: 6000,
          essential: true,
          curve: 1.42,
        });
      }, 1300);
      timers.push(flyTimer);

      // Add Bihar mask layer and boundary
      const maskTimer = setTimeout(() => {
        try {
          if (!mapInstanceRef.current) return;
          if (!mapInstance.isStyleLoaded || !mapInstance.isStyleLoaded()) return;

          // Add inverse mask source (darkens area outside Bihar)
          if (!mapInstance.getSource("inverse-mask")) {
            mapInstance.addSource("inverse-mask", {
              type: "geojson",
              data: {
                type: "Feature",
                geometry: {
                  type: "Polygon",
                  coordinates: [worldBounds, biharJson],
                },
              },
            });

            mapInstance.addLayer({
              id: "mask-layer",
              type: "fill",
              source: "inverse-mask",
              layout: {},
              paint: {
                "fill-color": "#000000",
                "fill-opacity": 0.7,
              },
            });
          }

          // Add Bihar boundary line source
          if (!mapInstance.getSource("bihar-boundary")) {
            mapInstance.addSource("bihar-boundary", {
              type: "geojson",
              data: {
                type: "Feature",
                geometry: {
                  type: "Polygon",
                  coordinates: [biharJson],
                },
              },
            });

            mapInstance.addLayer({
              id: "bihar-boundary-fill",
              type: "fill",
              source: "bihar-boundary",
              layout: {},
              paint: {
                "fill-color": "#FFD700",
                "fill-opacity": 0.05,
              },
            });

            mapInstance.addLayer({
              id: "bihar-boundary-line",
              type: "line",
              source: "bihar-boundary",
              layout: {
                "line-join": "round",
                "line-cap": "round",
              },
              paint: {
                "line-color": "#FFD700",
                "line-width": 3,
                "line-opacity": 0.9,
              },
            });

            mapInstance.addLayer({
              id: "bihar-boundary-glow",
              type: "line",
              source: "bihar-boundary",
              layout: {
                "line-join": "round",
                "line-cap": "round",
              },
              paint: {
                "line-color": "#FFA500",
                "line-width": 6,
                "line-opacity": 0.4,
                "line-blur": 3,
              },
            }, "bihar-boundary-line");
          }
        } catch (error) {
          console.error("[Map] Error adding mask layer:", error);
        }
      }, 6000);
      timers.push(maskTimer);

      setMapLoaded(true);
    };

    const onError = (e) => {
      console.error("[Map] Error:", e.error);
    };

    mapInstance.on("style.load", onStyleLoad);
    mapInstance.on("load", onLoad);
    mapInstance.on("error", onError);

    mapInstanceRef.current = mapInstance;
    setMap(mapInstance);

    // Cleanup
    return () => {
      // Clear all pending timers
      timers.forEach((t) => clearTimeout(t));

      if (mapInstanceRef.current) {
        // Remove event listeners before destroying
        mapInstanceRef.current.off("style.load", onStyleLoad);
        mapInstanceRef.current.off("load", onLoad);
        mapInstanceRef.current.off("error", onError);
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return {
    map,
    mapLoaded,
  };
};
