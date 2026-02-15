/**
 * useRouteAnalysis — counts features from visible map layers that fall
 * within the route buffer polygon.
 *
 * Uses map.querySourceFeatures() for loaded vector tile data and
 * Turf.js for spatial intersection checks.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { booleanPointInPolygon, booleanIntersects, point } from "@turf/turf";

/**
 * @param {object} map - MapLibre map instance
 * @param {object|null} bufferPolygon - GeoJSON Feature (Polygon) from Turf buffer
 * @param {object[]} visibleLayers - layer config objects with collection_name
 */
export function useRouteAnalysis(map, bufferPolygon, visibleLayers) {
  const [featureCounts, setFeatureCounts] = useState({});
  const [analyzing, setAnalyzing] = useState(false);
  const runIdRef = useRef(0);

  // Extract collection names from visible layers
  const collectionNames = (visibleLayers || [])
    .filter((l) => l.collection_name)
    .map((l) => l.collection_name);

  const analyze = useCallback(() => {
    if (!map || !bufferPolygon || collectionNames.length === 0) {
      setFeatureCounts({});
      setAnalyzing(false);
      return;
    }

    setAnalyzing(true);
    const thisId = ++runIdRef.current;

    const counts = {};

    for (const collectionName of collectionNames) {
      const sourceId = `source-${collectionName}`;

      // Check source exists
      if (!map.getSource(sourceId)) {
        counts[collectionName] = 0;
        continue;
      }

      try {
        const features = map.querySourceFeatures(sourceId, {
          sourceLayer: collectionName,
        });

        // Deduplicate by a combination of properties (tiles can duplicate features)
        const seen = new Set();
        let count = 0;

        for (const feature of features) {
          // Build a unique key from feature id or coordinates
          let key;
          if (feature.id !== undefined && feature.id !== null) {
            key = `${feature.id}`;
          } else if (feature.geometry) {
            const coords = feature.geometry.coordinates;
            key = JSON.stringify(coords);
          } else {
            continue;
          }

          if (seen.has(key)) continue;
          seen.add(key);

          if (!feature.geometry) continue;

          try {
            const geomType = feature.geometry.type;
            if (geomType === "Point" || geomType === "MultiPoint") {
              const coords = geomType === "Point"
                ? [feature.geometry.coordinates]
                : feature.geometry.coordinates;
              for (const c of coords) {
                if (booleanPointInPolygon(point(c), bufferPolygon)) {
                  count++;
                  break;
                }
              }
            } else {
              // Line, Polygon, etc. — use booleanIntersects
              if (booleanIntersects(feature, bufferPolygon)) {
                count++;
              }
            }
          } catch {
            // Skip malformed features
          }
        }

        counts[collectionName] = count;
      } catch (err) {
        console.error(`[useRouteAnalysis] Error querying ${collectionName}:`, err);
        counts[collectionName] = 0;
      }
    }

    if (runIdRef.current === thisId) {
      setFeatureCounts(counts);
      setAnalyzing(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, bufferPolygon, collectionNames.join(",")]);

  // Re-analyze when buffer or selected layers change
  useEffect(() => {
    analyze();
  }, [analyze]);

  // Also re-analyze on map idle (tiles may have loaded)
  useEffect(() => {
    if (!map) return;
    const onIdle = () => analyze();
    map.on("idle", onIdle);
    return () => map.off("idle", onIdle);
  }, [map, analyze]);

  return { featureCounts, analyzing };
}
