/**
 * Custom hook for user geolocation
 */

import { useState, useEffect, useRef } from "react";

export const useGeolocation = (map, options = {}) => {
  const [userLocation, setUserLocation] = useState(null);
  const [error, setError] = useState(null);
  const [tracking, setTracking] = useState(false);
  const watchIdRef = useRef(null);
  const markerRef = useRef(null);

  // Start tracking user location
  const startTracking = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    setTracking(true);
    setError(null);

    const successHandler = (position) => {
      const { latitude, longitude } = position.coords;
      const location = [longitude, latitude];

      setUserLocation(location);

      if (map && map.isStyleLoaded()) {
        // Add or update marker
        if (!markerRef.current) {
          // Create geolocation source and layer
          if (!map.getSource("user-location")) {
            map.addSource("user-location", {
              type: "geojson",
              data: {
                type: "Feature",
                geometry: {
                  type: "Point",
                  coordinates: location,
                },
              },
            });

            // Add outer circle (pulse effect)
            map.addLayer({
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

            // Add inner circle (solid green dot)
            map.addLayer({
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
          // Update existing marker position
          if (map.getSource("user-location")) {
            map.getSource("user-location").setData({
              type: "Feature",
              geometry: {
                type: "Point",
                coordinates: location,
              },
            });
          }
        }
      }

      console.log("[Geolocation] User location:", latitude, longitude);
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

    // Watch position with high accuracy
    watchIdRef.current = navigator.geolocation.watchPosition(
      successHandler,
      errorHandler,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Stop tracking user location
  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    // Remove marker from map
    if (map && markerRef.current) {
      if (map.getLayer("user-location-inner")) {
        map.removeLayer("user-location-inner");
      }
      if (map.getLayer("user-location-outer")) {
        map.removeLayer("user-location-outer");
      }
      if (map.getSource("user-location")) {
        map.removeSource("user-location");
      }
      markerRef.current = null;
    }

    setTracking(false);
    setUserLocation(null);
  };

  // Fly to user location
  const flyToUserLocation = () => {
    if (userLocation && map) {
      map.flyTo({
        center: userLocation,
        zoom: 15,
        duration: 2000,
      });
    }
  };

  // Auto-start tracking if enabled in options
  useEffect(() => {
    if (options.autoStart && map && map.isStyleLoaded()) {
      startTracking();
    }

    // Cleanup on unmount
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [map, options.autoStart]);

  return {
    userLocation,
    error,
    tracking,
    startTracking,
    stopTracking,
    flyToUserLocation,
  };
};
