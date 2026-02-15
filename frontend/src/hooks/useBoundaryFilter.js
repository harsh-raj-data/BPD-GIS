/**
 * useBoundaryFilter -- manages cascading District -> Block -> Panchayat -> Village filter state.
 *
 * Dropdown options come from static boundaryHierarchy.json.
 * Boundary polygons are fetched from GET /api/boundaries/:level/:name (static files on backend).
 */

import { useState, useMemo, useCallback, useRef } from "react";
import hierarchy from "../constants/boundaryHierarchy.json";
import { boundariesApi } from "../services/api";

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
  const [loading, setLoading] = useState({
    district: false, block: false, panchayat: false, village: false,
  });

  // Track the latest fetch to avoid stale responses
  const fetchIdRef = useRef(0);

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

  /**
   * Fetch boundary polygon from static backend API.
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

    const thisId = ++fetchIdRef.current;

    setLoading((prev) => ({ ...prev, [levelKey]: true }));

    try {
      const items = await boundariesApi.get(apiPath, parentName);

      // Only apply if this is still the latest fetch
      if (fetchIdRef.current !== thisId) return;

      const match = Array.isArray(items) ? items.find((item) => item.name === name) : null;

      if (match && match.geometry) {
        setSelectedBoundary({
          type: "Feature",
          properties: { level: levelKey, name },
          geometry: match.geometry,
        });
      }
    } catch (err) {
      console.error(`[useBoundaryFilter] Failed to fetch ${levelKey} boundary:`, err);
      if (fetchIdRef.current === thisId) {
        setSelectedBoundary(null);
      }
    } finally {
      setLoading((prev) => ({ ...prev, [levelKey]: false }));
    }
  }, []);

  // Handle selection -- uses state updater to avoid stale closures
  const handleSelect = useCallback((levelKey, value) => {
    const idx = LEVELS.indexOf(levelKey);

    setSelections((prev) => {
      const next = { ...prev, [levelKey]: value };
      for (let i = idx + 1; i < LEVELS.length; i++) next[LEVELS[i]] = null;

      // Fetch boundary with the new selections (run after state update via microtask)
      Promise.resolve().then(() => {
        if (value) {
          fetchBoundary(levelKey, value, next);
        } else if (idx > 0 && next[LEVELS[idx - 1]]) {
          fetchBoundary(LEVELS[idx - 1], next[LEVELS[idx - 1]], next);
        } else {
          setSelectedBoundary(null);
        }
      });

      return next;
    });
  }, [fetchBoundary]);

  const handleReset = useCallback(() => {
    fetchIdRef.current++;
    setSelections({ district: null, block: null, panchayat: null, village: null });
    setSelectedBoundary(null);
    setLoading({ district: false, block: false, panchayat: false, village: false });
  }, []);

  return { selections, options, loading, selectedBoundary, handleSelect, handleReset };
}
