/**
 * Custom hook for managing map layers data -- fetches from MongoDB via API.
 */

import { useState, useEffect, useCallback } from "react";
import { layersApi } from "../services/api";

export const useMapLayers = () => {
  const [departments, setDepartments] = useState([]);
  const [allLayers, setAllLayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        // Fetch independently so partial success is possible
        const [deptsResult, layersResult] = await Promise.allSettled([
          layersApi.getDepartments(),
          layersApi.getMapLayers(),
        ]);

        if (cancelled) return;

        if (deptsResult.status === "fulfilled") {
          // Filter out departments that have no usable tile layers
          const HIDDEN_DEPTS = ["Youth, Arts & Culture Department, Bihar"];
          const filtered = deptsResult.value.filter(
            (d) => !HIDDEN_DEPTS.includes(d.department)
          );
          setDepartments(filtered);
        } else {
          console.error("Error fetching departments:", deptsResult.reason);
        }

        if (layersResult.status === "fulfilled") {
          setAllLayers(layersResult.value);
        } else {
          console.error("Error fetching layers:", layersResult.reason);
        }

        // Only set error if both failed
        if (deptsResult.status === "rejected" && layersResult.status === "rejected") {
          setError("Failed to load layer configuration");
        }
      } catch (err) {
        console.error("Error fetching layer config:", err);
        if (!cancelled) {
          setError(err.message || "Failed to load layer configuration");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => { cancelled = true; };
  }, []);

  // Get layers by department
  const getLayersByDepartment = useCallback(
    (departmentId) =>
      allLayers.filter((l) => l.parent_id === departmentId && l.type === "layer"),
    [allLayers]
  );

  // Get sub-layers by parent layer
  const getSubLayersByParent = useCallback(
    (parentLayerId) =>
      allLayers.filter((l) => l.parent_id === parentLayerId && l.type === "sub_layer"),
    [allLayers]
  );

  // Build hierarchical structure: dept -> layers -> sub-layers
  const buildLayerHierarchy = useCallback(() => {
    return departments.map((dept) => {
      const deptLayers = getLayersByDepartment(dept.id);
      const layersWithSubLayers = deptLayers.map((layer) => ({
        ...layer,
        subLayers: getSubLayersByParent(layer.id),
      }));
      return { ...dept, layers: layersWithSubLayers };
    });
  }, [departments, getLayersByDepartment, getSubLayersByParent]);

  return {
    departments,
    allLayers,
    loading,
    error,
    buildLayerHierarchy,
  };
};
