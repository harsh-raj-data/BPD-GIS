/**
 * MapContainer Component
 * Main container that orchestrates map, layers, and UI
 */

import React, { useState, useCallback } from "react";
import MapRenderer from "./MapRenderer";
import LayerManager from "./LayerManager";
import Header from "../UI/Header";
import LayerMenuOriginal from "../Layers/LayerMenuOriginal";
import { useMapLayers } from "../../hooks/useMapLayers";
import { useGeolocation } from "../../hooks/useGeolocation";
import { useBoundaryFilter } from "../../hooks/useBoundaryFilter";
import { useBoundaryHighlight } from "../../hooks/useBoundaryHighlight";
import { Box, CircularProgress, IconButton, Tooltip } from "@mui/material";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import "./MapContainer.css";

const MapContainer = () => {
  const [map, setMap] = useState(null);
  const [visibleLayers, setVisibleLayers] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Fetch departments and layers (static — no API)
  const {
    departments,
    loading,
    error,
    buildLayerHierarchy,
  } = useMapLayers();

  // Handle map load
  const handleMapLoad = useCallback((mapInstance) => {
    console.log("[MapContainer] Map loaded");
    setMap(mapInstance);
  }, []);

  // Handle layer toggle (simplified for LayerMenuOriginal)
  const handleLayerToggle = useCallback((layer) => {
    setVisibleLayers((prev) => {
      const isVisible = prev.some((l) => l.id === layer.id);
      if (isVisible) {
        return prev.filter((l) => l.id !== layer.id);
      } else {
        return [...prev, layer];
      }
    });
  }, []);

  // Handle menu toggle
  const handleMenuToggle = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  // Boundary filter hook
  const {
    selections,
    options: boundaryOptions,
    loading: boundaryLoading,
    selectedBoundary,
    handleSelect: handleBoundarySelect,
    handleReset: handleBoundaryReset,
  } = useBoundaryFilter();

  // Boundary highlight — inverse mask + outline + zoom
  useBoundaryHighlight(map, selectedBoundary);

  // Geolocation hook
  const {
    userLocation,
    error: locationError,
    tracking,
    startTracking,
    stopTracking,
    flyToUserLocation,
  } = useGeolocation(map, { autoStart: false });

  // Handle location button click
  const handleLocationClick = useCallback(() => {
    if (!tracking) {
      startTracking();
    } else {
      flyToUserLocation();
    }
  }, [tracking, startTracking, flyToUserLocation]);

  if (loading) {
    return (
      <Box className="map-loading">
        <CircularProgress />
        <Box mt={2}>Loading GIS System...</Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box className="map-error">
        <Box>Error loading map: {error}</Box>
      </Box>
    );
  }

  const hierarchy = buildLayerHierarchy();

  return (
    <div className="map-container-wrapper">
      {/* Header Bar — includes filter popover */}
      <Header
        onMenuToggle={handleMenuToggle}
        selections={selections}
        boundaryOptions={boundaryOptions}
        boundaryLoading={boundaryLoading}
        onBoundarySelect={handleBoundarySelect}
        onBoundaryReset={handleBoundaryReset}
      />

      {/* Layer Menu Sidebar */}
      <LayerMenuOriginal
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        departments={hierarchy}
        visibleLayers={visibleLayers}
        onLayerToggle={handleLayerToggle}
      />

      {/* Map Renderer */}
      <MapRenderer onMapLoad={handleMapLoad}>
        {(mapInstance) => (
          <>
            <LayerManager
              map={mapInstance}
              visibleLayers={visibleLayers}
              onLayerLoad={(layer) => console.log("[MapContainer] Layer loaded:", layer.layer)}
            />

            {/* Location Button */}
            <Tooltip title={tracking ? "Go to my location" : "Show my location"} placement="left">
              <IconButton
                onClick={handleLocationClick}
                sx={{
                  position: "absolute",
                  bottom: 120,
                  right: 10,
                  backgroundColor: "white",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  "&:hover": {
                    backgroundColor: "#f5f5f5",
                  },
                  zIndex: 1,
                }}
              >
                <MyLocationIcon sx={{ color: tracking ? "#4CAF50" : "#666" }} />
              </IconButton>
            </Tooltip>
          </>
        )}
      </MapRenderer>
    </div>
  );
};

export default MapContainer;
