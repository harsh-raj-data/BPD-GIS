/**
 * Custom hook for managing map layers data
 */

import { useState, useEffect, useCallback } from "react";
import { departmentsApi, layersApi } from "../services/api";

export const useMapLayers = () => {
  const [departments, setDepartments] = useState([]);
  const [allLayers, setAllLayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch departments
  const fetchDepartments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await departmentsApi.getAll();
      setDepartments(data);
      return data;
    } catch (err) {
      setError(err.message);
      console.error("Error fetching departments:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all layers
  const fetchLayers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await layersApi.getAll();
      setAllLayers(data);
      return data;
    } catch (err) {
      setError(err.message);
      console.error("Error fetching layers:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Get layers by department
  const getLayersByDepartment = useCallback(
    (departmentId) => {
      return allLayers.filter(
        (layer) => layer.parent_id === departmentId && layer.type === "layer"
      );
    },
    [allLayers]
  );

  // Get sub-layers by parent layer
  const getSubLayersByParent = useCallback(
    (parentLayerId) => {
      return allLayers.filter(
        (layer) => layer.parent_id === parentLayerId && layer.type === "sub_layer"
      );
    },
    [allLayers]
  );

  // Get all sub-layers with collection names
  const getAllSubLayers = useCallback(() => {
    return allLayers.filter(
      (layer) => layer.type === "sub_layer" && layer.collection_name
    );
  }, [allLayers]);

  // Build hierarchical structure: dept -> layers -> sub-layers
  const buildLayerHierarchy = useCallback(() => {
    const hierarchy = departments.map((dept) => {
      const deptLayers = getLayersByDepartment(dept.id);

      const layersWithSubLayers = deptLayers.map((layer) => ({
        ...layer,
        subLayers: getSubLayersByParent(layer.id),
      }));

      return {
        ...dept,
        layers: layersWithSubLayers,
      };
    });

    return hierarchy;
  }, [departments, getLayersByDepartment, getSubLayersByParent]);

  // Initialize - fetch both departments and layers
  useEffect(() => {
    const initialize = async () => {
      await Promise.all([fetchDepartments(), fetchLayers()]);
    };
    initialize();
  }, [fetchDepartments, fetchLayers]);

  return {
    departments,
    allLayers,
    loading,
    error,
    fetchDepartments,
    fetchLayers,
    getLayersByDepartment,
    getSubLayersByParent,
    getAllSubLayers,
    buildLayerHierarchy,
  };
};
