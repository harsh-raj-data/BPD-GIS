/**
 * useDistrictComparison — manages comparison mode state.
 *
 * Tracks selected districts (max 3), fetches stats + boundaries,
 * and assigns colors for map highlighting.
 */

import { useState, useCallback, useRef } from "react";
import { districtStatsApi, boundariesApi } from "../services/api";

const COMPARE_COLORS = ["#1a73e8", "#e8710a", "#0d904f", "#9c27b0"];
const MAX_DISTRICTS = 4;

export function useDistrictComparison() {
  const [compareMode, setCompareMode] = useState(false);
  const [selectedDistricts, setSelectedDistricts] = useState([]); // [{name, color}]
  const [districtStats, setDistrictStats] = useState([]);
  const [districtBoundaries, setDistrictBoundaries] = useState([]); // GeoJSON Features
  const [allStats, setAllStats] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchIdRef = useRef(0);

  /** Fetch all 38 district stats (for overview / autocomplete) */
  const fetchAllStats = useCallback(async () => {
    try {
      const data = await districtStatsApi.getAll();
      setAllStats(data);
    } catch (err) {
      console.error("[useDistrictComparison] fetchAllStats error:", err);
    }
  }, []);

  /** Fetch stats + boundaries for currently selected districts */
  const fetchComparisonData = useCallback(async (districts) => {
    if (districts.length === 0) {
      setDistrictStats([]);
      setDistrictBoundaries([]);
      return;
    }

    const thisId = ++fetchIdRef.current;
    setLoading(true);

    try {
      const names = districts.map((d) => d.name);

      // Fetch stats and boundaries in parallel
      const [stats, allBoundaries] = await Promise.all([
        districtStatsApi.compare(names),
        boundariesApi.get("districts", "_all"),
      ]);

      if (fetchIdRef.current !== thisId) return;

      setDistrictStats(stats);

      // Extract matching boundary features
      const features = [];
      for (const name of names) {
        const match = allBoundaries.find((b) => b.name === name);
        if (match && match.geometry) {
          features.push({
            type: "Feature",
            properties: { name },
            geometry: match.geometry,
          });
        }
      }
      setDistrictBoundaries(features);
    } catch (err) {
      console.error("[useDistrictComparison] fetchComparisonData error:", err);
      if (fetchIdRef.current === thisId) {
        setDistrictStats([]);
        setDistrictBoundaries([]);
      }
    } finally {
      if (fetchIdRef.current === thisId) setLoading(false);
    }
  }, []);

  /** Enable comparison mode */
  const enableCompare = useCallback(() => {
    setCompareMode(true);
    fetchAllStats();
  }, [fetchAllStats]);

  /** Disable comparison mode and clear state */
  const disableCompare = useCallback(() => {
    fetchIdRef.current++;
    setCompareMode(false);
    setSelectedDistricts([]);
    setDistrictStats([]);
    setDistrictBoundaries([]);
    setLoading(false);
  }, []);

  /** Toggle a district in the selection (add/remove) */
  const toggleDistrict = useCallback((name) => {
    setSelectedDistricts((prev) => {
      const existing = prev.find((d) => d.name === name);
      let next;
      if (existing) {
        // Remove it
        next = prev.filter((d) => d.name !== name);
        // Reassign colors to keep them sequential
        next = next.map((d, i) => ({ ...d, color: COMPARE_COLORS[i] }));
      } else {
        if (prev.length >= MAX_DISTRICTS) return prev; // max reached
        next = [...prev, { name, color: COMPARE_COLORS[prev.length] }];
      }
      // Fetch data for the new selection
      fetchComparisonData(next);
      return next;
    });
  }, [fetchComparisonData]);

  /** Set districts directly (from Autocomplete onChange) */
  const setDistricts = useCallback((names) => {
    const clamped = names.slice(0, MAX_DISTRICTS);
    const next = clamped.map((name, i) => ({ name, color: COMPARE_COLORS[i] }));
    setSelectedDistricts(next);
    fetchComparisonData(next);
  }, [fetchComparisonData]);

  return {
    compareMode,
    selectedDistricts,
    districtStats,
    districtBoundaries,
    allStats,
    loading,
    enableCompare,
    disableCompare,
    toggleDistrict,
    setDistricts,
    fetchAllStats,
  };
}
