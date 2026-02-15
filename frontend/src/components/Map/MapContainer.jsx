/**
 * MapContainer Component
 * Main container that orchestrates map, layers, and UI
 */

import React, { useState, useCallback } from "react";
import MapRenderer from "./MapRenderer";
import LayerManager from "./LayerManager";
import Header from "../UI/Header";
import LayerMenuOriginal from "../Layers/LayerMenuOriginal";
import ComparePanel from "../Compare/ComparePanel";
import RoutePlannerPanel from "../RoutePlanner/RoutePlannerPanel";
import { useMapLayers } from "../../hooks/useMapLayers";
import { useGeolocation } from "../../hooks/useGeolocation";
import { useBoundaryFilter } from "../../hooks/useBoundaryFilter";
import { useBoundaryHighlight } from "../../hooks/useBoundaryHighlight";
import { useDistrictComparison } from "../../hooks/useDistrictComparison";
import { useComparisonHighlight } from "../../hooks/useComparisonHighlight";
import { useRoutePlanner } from "../../hooks/useRoutePlanner";
import { useRouteHighlight } from "../../hooks/useRouteHighlight";
import { useRouteAnalysis } from "../../hooks/useRouteAnalysis";
import { Box, CircularProgress, IconButton, Tooltip } from "@mui/material";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import boundaryHierarchy from "../../constants/boundaryHierarchy.json";
import "./MapContainer.css";

const MapContainer = () => {
  const [map, setMap] = useState(null);
  const [visibleLayers, setVisibleLayers] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Fetch departments and layers from API
  const {
    departments,
    loading,
    error,
    buildLayerHierarchy,
  } = useMapLayers();

  // Handle map load
  const handleMapLoad = useCallback((mapInstance) => {
    setMap(mapInstance);
  }, []);

  // Handle layer toggle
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

  // District comparison hook
  const {
    compareMode,
    selectedDistricts,
    districtStats,
    districtBoundaries,
    loading: compareLoading,
    enableCompare,
    disableCompare,
    setDistricts,
  } = useDistrictComparison();

  // Route planner hook
  const {
    routeMode,
    origin,
    destination,
    routeGeometry,
    routeDistance,
    routeDuration,
    bufferDistance,
    bufferPolygon,
    loading: routeLoading,
    geocodeLoading,
    searchLocation,
    setOrigin,
    setDestination,
    swapOriginDestination,
    setBufferDistance,
    enableRoutePlanner,
    disableRoutePlanner,
    clearRoute,
  } = useRoutePlanner();

  // Route highlight — only when route mode is active
  useRouteHighlight(
    map,
    routeMode ? routeGeometry : null,
    routeMode ? bufferPolygon : null,
    routeMode ? origin : null,
    routeMode ? destination : null
  );

  // Route analysis — analyzes whatever layers are visible via sidebar
  const { featureCounts, analyzing } = useRouteAnalysis(
    map,
    routeMode ? bufferPolygon : null,
    routeMode ? visibleLayers : []
  );

  // District list for comparison autocomplete
  const districtList = React.useMemo(
    () => Object.keys(boundaryHierarchy).sort(),
    []
  );

  // Entering compare mode resets boundary filter and exits route mode
  const handleEnableCompare = useCallback(() => {
    handleBoundaryReset();
    if (routeMode) disableRoutePlanner();
    enableCompare();
  }, [handleBoundaryReset, routeMode, disableRoutePlanner, enableCompare]);

  // Entering route mode resets boundary filter and exits compare mode
  const handleEnableRoutePlanner = useCallback(() => {
    handleBoundaryReset();
    if (compareMode) disableCompare();
    enableRoutePlanner();
  }, [handleBoundaryReset, compareMode, disableCompare, enableRoutePlanner]);

  // Home: reset everything and fly back to Bihar
  const handleHome = useCallback(() => {
    if (compareMode) disableCompare();
    if (routeMode) disableRoutePlanner();
    handleBoundaryReset();
    if (map) {
      map.flyTo({
        center: [85.116776, 25.59947],
        zoom: 7,
        pitch: 0,
        bearing: 0,
        duration: 1400,
      });
    }
  }, [map, compareMode, disableCompare, routeMode, disableRoutePlanner, handleBoundaryReset]);

  // Boundary highlight -- disabled when compare mode or route mode is active
  useBoundaryHighlight(map, (compareMode || routeMode) ? null : selectedBoundary);

  // Comparison highlight -- only active when compare mode is on
  useComparisonHighlight(map, compareMode ? districtBoundaries : [], selectedDistricts);

  // Geolocation hook
  const {
    tracking,
    startTracking,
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
      {/* Header Bar -- includes filter popover + compare + route buttons */}
      <Header
        onMenuToggle={handleMenuToggle}
        isMenuOpen={isMenuOpen}
        selections={selections}
        boundaryOptions={boundaryOptions}
        boundaryLoading={boundaryLoading}
        onBoundarySelect={handleBoundarySelect}
        onBoundaryReset={handleBoundaryReset}
        compareMode={compareMode}
        selectedDistricts={selectedDistricts}
        onEnableCompare={handleEnableCompare}
        onDisableCompare={disableCompare}
        routeMode={routeMode}
        onEnableRoutePlanner={handleEnableRoutePlanner}
        onDisableRoutePlanner={disableRoutePlanner}
        onHome={handleHome}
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
            />

            {/* Location Button */}
            <Tooltip title={tracking ? "Go to my location" : "Show my location"} placement="left">
              <IconButton
                aria-label={tracking ? "Go to my location" : "Show my location"}
                onClick={handleLocationClick}
                sx={{
                  position: "absolute",
                  bottom: 120,
                  right: 10,
                  backgroundColor: "rgba(255,255,255,0.92)",
                  backdropFilter: "blur(12px)",
                  boxShadow: "0 2px 12px rgba(0,40,100,0.1)",
                  border: "1px solid rgba(0,60,120,0.06)",
                  borderRadius: "10px",
                  width: 36,
                  height: 36,
                  "&:hover": {
                    backgroundColor: "rgba(0,102,204,0.06)",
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

      {/* Compare Panel (bottom drawer) */}
      {compareMode && (
        <ComparePanel
          districtList={districtList}
          selectedDistricts={selectedDistricts}
          districtStats={districtStats}
          districtBoundaries={districtBoundaries}
          loading={compareLoading}
          onDistrictsChange={setDistricts}
          onClose={disableCompare}
          onHome={handleHome}
          layerHierarchy={hierarchy}
        />
      )}

      {/* Route Planner Panel (right drawer) */}
      {routeMode && (
        <RoutePlannerPanel
          origin={origin}
          destination={destination}
          routeGeometry={routeGeometry}
          routeDistance={routeDistance}
          routeDuration={routeDuration}
          bufferDistance={bufferDistance}
          featureCounts={featureCounts}
          analyzing={analyzing}
          loading={routeLoading}
          geocodeLoading={geocodeLoading}
          visibleLayers={visibleLayers}
          searchLocation={searchLocation}
          onSetOrigin={setOrigin}
          onSetDestination={setDestination}
          onSwap={swapOriginDestination}
          onSetBufferDistance={setBufferDistance}
          onClearRoute={clearRoute}
          onClose={disableRoutePlanner}
        />
      )}
    </div>
  );
};

export default MapContainer;
