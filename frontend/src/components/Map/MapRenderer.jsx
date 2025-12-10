/**
 * MapRenderer Component
 * Handles MapLibre GL map rendering and initialization
 */

import React, { useRef, useEffect } from "react";
import { useMapInstance } from "../../hooks/useMapInstance";
import "maplibre-gl/dist/maplibre-gl.css";
import "./MapRenderer.css";

const MapRenderer = ({ onMapLoad, mapStyle, children }) => {
  const mapContainerRef = useRef(null);
  const { map, mapLoaded } = useMapInstance(mapContainerRef, {
    style: mapStyle,
  });

  useEffect(() => {
    if (map && mapLoaded && onMapLoad) {
      onMapLoad(map);
    }
  }, [map, mapLoaded, onMapLoad]);

  return (
    <div className="map-renderer">
      <div ref={mapContainerRef} className="map-container" />
      {map && mapLoaded && children && children(map)}
    </div>
  );
};

export default MapRenderer;
