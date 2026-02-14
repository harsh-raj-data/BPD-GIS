/**
 * useBoundaryFilter — manages cascading District → Block → Panchayat → Village filter state.
 *
 * Dropdown options come from static boundaryHierarchy.json.
 * Boundary polygons are fetched from GET /api/boundaries/:level/:name (static files on backend).
 */

import { useState, useMemo, useCallback, useRef } from "react";
import hierarchy from "../constants/boundaryHierarchy.json";
import axios from "axios";
import { API_BASE_URL } from "../constants/config";

const sorted = (arr) => [...arr].sort((a, b) => a.localeCompare(b));

const LEVELS = ["district", "block", "panchayat", "village"];
const LEVEL_API_PATH = {
  district: "districts",
  block: "blocks",
  panchayat: "panchayats",
  village: "villages",
};

export function useBoundaryFilter() {
  const [selections, setSelections] = useState({
    district: null, block: null, panchayat: null, village: null,
  });
  const [selectedBoundary, setSelectedBoundary] = useState(null);

  // Keep a ref to the latest selections so fetchBoundary always reads fresh values
  const selectionsRef = useRef(selections);
  selectionsRef.current = selections;

  // Derive dropdown options from static hierarchy
  const options = useMemo(() => {
    const d = selections.district;
    const b = selections.block;
    const p = selections.panchayat;
    return {
      district:  sorted(Object.keys(hierarchy)),
      block:     d && hierarchy[d] ? sorted(Object.keys(hierarchy[d])) : [],
      panchayat: d && b && hierarchy[d]?.[b] ? sorted(Object.keys(hierarchy[d][b])) : [],
      village:   d && b && p && hierarchy[d]?.[b]?.[p] ? sorted(hierarchy[d][b][p]) : [],
    };
  }, [selections.district, selections.block, selections.panchayat]);

  const loading = { district: false, block: false, panchayat: false, village: false };

  /**
   * Fetch boundary polygon from static backend API.
   * @param {string} levelKey - district|block|panchayat|village
   * @param {string} name - the selected boundary name
   * @param {object} currentSelections - the selections object at call time
   */
  const fetchBoundary = useCallback(async (levelKey, name, currentSelections) => {
    if (!name) { setSelectedBoundary(null); return; }

    const apiPath = LEVEL_API_PATH[levelKey];
    if (!apiPath) return;

    // Determine the parent name to form the file path
    let parentName;
    if (levelKey === "district") {
      parentName = "_all";
    } else if (levelKey === "block") {
      parentName = currentSelections.district;
    } else if (levelKey === "panchayat") {
      parentName = currentSelections.block;
    } else if (levelKey === "village") {
      parentName = currentSelections.panchayat;
    }

    if (!parentName) return;

    try {
      const resp = await axios.get(
        `${API_BASE_URL}/api/boundaries/${apiPath}/${encodeURIComponent(parentName)}`
      );
      const items = resp.data; // array of { name, geometry }
      const match = items.find((item) => item.name === name);

      if (match && match.geometry) {
        setSelectedBoundary({
          type: "Feature",
          properties: { level: levelKey, name },
          geometry: match.geometry,
        });
      }
    } catch (err) {
      console.error(`[useBoundaryFilter] Failed to fetch ${levelKey} boundary:`, err);
    }
  }, []);

  // Handle selection
  const handleSelect = useCallback((levelKey, value) => {
    const idx = LEVELS.indexOf(levelKey);

    // Build the new selections immediately
    const prev = selectionsRef.current;
    const next = { ...prev, [levelKey]: value };
    for (let i = idx + 1; i < LEVELS.length; i++) next[LEVELS[i]] = null;
    setSelections(next);

    if (value) {
      fetchBoundary(levelKey, value, next);
    } else {
      // Cleared — show parent boundary or nothing
      if (idx > 0) {
        const parentKey = LEVELS[idx - 1];
        if (next[parentKey]) {
          fetchBoundary(parentKey, next[parentKey], next);
        } else {
          setSelectedBoundary(null);
        }
      } else {
        setSelectedBoundary(null);
      }
    }
  }, [fetchBoundary]);

  const handleReset = useCallback(() => {
    setSelections({ district: null, block: null, panchayat: null, village: null });
    setSelectedBoundary(null);
  }, []);

  return { selections, options, loading, selectedBoundary, handleSelect, handleReset };
}
