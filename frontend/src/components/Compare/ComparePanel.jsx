/**
 * ComparePanel — full-screen overlay for side-by-side district comparison.
 * Each district shows a hero satellite map + compact stat strip at bottom.
 * Includes layer toggle chips so users can overlay vector layers on mini maps.
 */

import React, { useState, useMemo, useCallback } from "react";
import {
  IconButton,
  Autocomplete,
  TextField,
  Chip,
  Tooltip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RemoveIcon from "@mui/icons-material/Remove";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import HomeIcon from "@mui/icons-material/Home";
import LayersIcon from "@mui/icons-material/Layers";
import DistrictMiniMap from "./DistrictMiniMap";
import "./ComparePanel.css";

const fmt = new Intl.NumberFormat("en-IN");

const STATS = [
  { key: "total_land_area", label: "Area", unit: "ha" },
  { key: "population", label: "Population", unit: "" },
  { key: "number_of_schools", label: "Schools", unit: "" },
  { key: "forest_area_hectare", label: "Forest", unit: "ha" },
  { key: "houses_completed", label: "Houses", unit: "" },
  { key: "agriculture_area_hectare", label: "Agri.", unit: "ha" },
  { key: "anganwadi_count", label: "AWC", unit: "" },
];

const ComparePanel = ({
  districtList,
  selectedDistricts,
  districtStats,
  districtBoundaries,
  loading,
  onDistrictsChange,
  onClose,
  onHome,
  layerHierarchy,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [compareVisibleLayers, setCompareVisibleLayers] = useState([]);

  // Flatten all sub-layers from the hierarchy for the layer toggle chips
  const allSubLayers = useMemo(() => {
    if (!layerHierarchy) return [];
    return layerHierarchy.flatMap((dept) =>
      (dept.layers || []).flatMap((layer) => layer.subLayers || [])
    );
  }, [layerHierarchy]);

  // Toggle a layer on/off for all mini maps
  const handleLayerToggle = useCallback((subLayer) => {
    setCompareVisibleLayers((prev) => {
      const exists = prev.some((l) => l.id === subLayer.id);
      if (exists) return prev.filter((l) => l.id !== subLayer.id);
      return [...prev, subLayer];
    });
  }, []);

  const statsByName = useMemo(() => {
    const m = {};
    for (const s of districtStats) m[s.district_name] = s;
    return m;
  }, [districtStats]);

  const boundaryByName = useMemo(() => {
    const m = {};
    for (const b of districtBoundaries) {
      if (b.properties?.name) m[b.properties.name] = b;
    }
    return m;
  }, [districtBoundaries]);

  const selectedNames = selectedDistricts.map((d) => d.name);
  const colorMap = {};
  selectedDistricts.forEach((d) => { colorMap[d.name] = d.color; });

  /* ── Minimized bar ── */
  if (minimized) {
    return (
      <div className="cp-minimized">
        <div className="cp-minimized-left">
          {selectedDistricts.map((d) => (
            <Chip
              key={d.name}
              label={d.name}
              size="small"
              sx={{
                backgroundColor: d.color, color: "#fff",
                fontWeight: 700, fontSize: "11px", height: 24,
              }}
            />
          ))}
          {selectedDistricts.length === 0 && (
            <span className="cp-minimized-hint">No districts selected</span>
          )}
        </div>
        <div className="cp-minimized-right">
          <Tooltip title="Expand comparison">
            <IconButton size="small" onClick={() => setMinimized(false)}>
              <OpenInFullIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Close">
            <IconButton size="small" onClick={onClose}>
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    );
  }

  /* ── Expanded overlay ── */
  return (
    <div className="cp-overlay">
      {/* Header */}
      <div className="cp-header">
        <div className="cp-header-left">
          <Tooltip title="Home - Back to map">
            <IconButton size="small" onClick={onHome} sx={{ color: "#fff", mr: 1 }}>
              <HomeIcon />
            </IconButton>
          </Tooltip>
          <div className="cp-header-title">District Comparison</div>
        </div>
        <div className="cp-header-actions">
          <Tooltip title="Minimize">
            <IconButton size="small" onClick={() => setMinimized(true)} sx={{ color: "#fff" }}>
              <RemoveIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Close">
            <IconButton size="small" onClick={onClose} sx={{ color: "#fff" }}>
              <CloseIcon />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* Selector: district picker + layer toggles */}
      <div className="cp-selector">
        <div className="cp-selector-district">
          <Autocomplete
            multiple
            size="small"
            options={districtList}
            value={selectedNames}
            onChange={(_, v) => onDistrictsChange(v)}
            getOptionDisabled={() => selectedNames.length >= 4}
            renderTags={(value, getTagProps) =>
              value.map((name, index) => (
                <Chip
                  {...getTagProps({ index })}
                  key={name}
                  label={name}
                  size="small"
                  sx={{
                    backgroundColor: colorMap[name] || "#999",
                    color: "#fff", fontWeight: 700, fontSize: "11px", height: 22,
                    "& .MuiChip-deleteIcon": { color: "rgba(255,255,255,0.7)" },
                  }}
                />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={selectedNames.length === 0 ? "Select up to 4 districts..." : ""}
                variant="outlined"
                size="small"
              />
            )}
            disableCloseOnSelect
            ListboxProps={{ style: { maxHeight: 180 } }}
            sx={{
              "& .MuiOutlinedInput-root": {
                py: "2px", backgroundColor: "#0d1117", borderRadius: "8px",
                color: "#e6edf3",
                "& fieldset": { borderColor: "#30363d" },
                "&:hover fieldset": { borderColor: "#58a6ff" },
              },
              "& .MuiInputBase-input::placeholder": { color: "#8b949e", opacity: 1 },
            }}
          />
        </div>

        {allSubLayers.length > 0 && (
          <>
            <div className="cp-selector-divider" />
            <div className="cp-layer-strip">
              <LayersIcon sx={{ fontSize: 16, color: "#8b949e", flexShrink: 0 }} />
              {allSubLayers.map((sl) => {
                const isActive = compareVisibleLayers.some((l) => l.id === sl.id);
                return (
                  <Chip
                    key={sl.id}
                    label={sl.layer}
                    size="small"
                    onClick={() => handleLayerToggle(sl)}
                    sx={{
                      height: 24,
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "10px",
                      fontWeight: 600,
                      backgroundColor: isActive ? (sl.asset_icon_colour || "#58a6ff") : "#21262d",
                      color: isActive ? "#fff" : "#8b949e",
                      border: `1px solid ${isActive ? (sl.asset_icon_colour || "#58a6ff") : "#30363d"}`,
                      "& .MuiChip-label": { px: 1 },
                      "&:hover": {
                        backgroundColor: isActive ? (sl.asset_icon_colour || "#58a6ff") : "#30363d",
                      },
                    }}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="cp-content">
        {loading ? (
          <div className="cp-empty">Loading comparison data...</div>
        ) : selectedDistricts.length === 0 ? (
          <div className="cp-empty">
            <p>Select districts above to start comparing</p>
          </div>
        ) : (
          <div className={`cp-columns cp-cols-${selectedDistricts.length}`}>
            {selectedDistricts.map((d) => {
              const stats = statsByName[d.name];
              const boundary = boundaryByName[d.name];
              return (
                <div key={d.name} className="cp-district">
                  {/* District name banner */}
                  <div className="cp-district-name" style={{ backgroundColor: d.color }}>
                    {stats?.district_name_display || d.name}
                  </div>

                  {/* Hero satellite map */}
                  <div className="cp-map-section">
                    {boundary ? (
                      <DistrictMiniMap
                        boundary={boundary}
                        color={d.color}
                        visibleLayers={compareVisibleLayers}
                      />
                    ) : (
                      <div className="cp-map-placeholder">Loading map...</div>
                    )}
                  </div>

                  {/* Compact stat strip */}
                  <div className="cp-stats-strip">
                    {STATS.map((s) => {
                      const val = stats?.[s.key] ?? 0;
                      const display = val > 0 ? fmt.format(val) : "-";
                      return (
                        <div key={s.key} className="cp-stat-item">
                          <div className="cp-stat-item-value">
                            {display}
                            {s.unit && val > 0 && <span className="cp-stat-item-unit"> {s.unit}</span>}
                          </div>
                          <div className="cp-stat-item-label">{s.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComparePanel;
