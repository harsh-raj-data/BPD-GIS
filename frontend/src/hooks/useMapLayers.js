/**
 * Custom hook for managing map layers data — fetches from MongoDB via API.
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
        const [depts, layers] = await Promise.all([
          layersApi.getDepartments(),
          layersApi.getMapLayers(),
        ]);
        if (!cancelled) {
          setDepartments(depts);
          setAllLayers(layers);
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
