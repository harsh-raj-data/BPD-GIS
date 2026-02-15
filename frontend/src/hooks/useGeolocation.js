/**
 * Custom hook for user geolocation
 */

import { useState, useEffect, useRef, useCallback } from "react";

export const useGeolocation = (map, options = {}) => {
  const [userLocation, setUserLocation] = useState(null);
  const [error, setError] = useState(null);
  const [tracking, setTracking] = useState(false);
  const watchIdRef = useRef(null);
  const markerRef = useRef(null);
  const mapRef = useRef(map);
  mapRef.current = map;

  // Start tracking user location
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    setTracking(true);
    setError(null);

    const successHandler = (position) => {
      const { latitude, longitude } = position.coords;
      const location = [longitude, latitude];
      const currentMap = mapRef.current;

      setUserLocation(location);

      if (currentMap && currentMap.isStyleLoaded()) {
        if (!markerRef.current) {
          if (!currentMap.getSource("user-location")) {
            currentMap.addSource("user-location", {
              type: "geojson",
              data: {
                type: "Feature",
                geometry: { type: "Point", coordinates: location },
              },
            });

            currentMap.addLayer({
              id: "user-location-outer",
              type: "circle",
              source: "user-location",
              paint: {
                "circle-radius": 20,
                "circle-color": "#4CAF50",
                "circle-opacity": 0.2,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#4CAF50",
                "circle-stroke-opacity": 0.4,
              },
            });

            currentMap.addLayer({
              id: "user-location-inner",
              type: "circle",
              source: "user-location",
              paint: {
                "circle-radius": 8,
                "circle-color": "#4CAF50",
                "circle-opacity": 1,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#FFFFFF",
              },
            });

            markerRef.current = true;
          }
        } else {
          if (currentMap.getSource("user-location")) {
            currentMap.getSource("user-location").setData({
              type: "Feature",
              geometry: { type: "Point", coordinates: location },
            });
          }
        }
      }
    };

    const errorHandler = (err) => {
      let errorMessage = "Unable to retrieve your location";
      switch (err.code) {
        case err.PERMISSION_DENIED:
          errorMessage = "Location permission denied";
          break;
        case err.POSITION_UNAVAILABLE:
          errorMessage = "Location information unavailable";
          break;
        case err.TIMEOUT:
          errorMessage = "Location request timed out";
          break;
        default:
          errorMessage = "An unknown error occurred";
      }
      setError(errorMessage);
      console.error("[Geolocation] Error:", errorMessage);
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      successHandler,
      errorHandler,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Stop tracking user location
  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    const currentMap = mapRef.current;
    if (currentMap && markerRef.current) {
      try {
        if (currentMap.getLayer("user-location-inner")) currentMap.removeLayer("user-location-inner");
        if (currentMap.getLayer("user-location-outer")) currentMap.removeLayer("user-location-outer");
        if (currentMap.getSource("user-location")) currentMap.removeSource("user-location");
      } catch { /* map may be disposed */ }
      markerRef.current = null;
    }

    setTracking(false);
    setUserLocation(null);
  }, []);

  // Fly to user location
  const flyToUserLocation = useCallback(() => {
    const currentMap = mapRef.current;
    if (userLocation && currentMap) {
      currentMap.flyTo({
        center: userLocation,
        zoom: 15,
        duration: 2000,
      });
    }
  }, [userLocation]);

  // Cleanup on unmount -- always clear the watch
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  return {
    userLocation,
    error,
    tracking,
    startTracking,
    stopTracking,
    flyToUserLocation,
  };
};
