/**
 * RoutePlannerPanel — right-side drawer for route planning.
 *
 * Location inputs, route summary, buffer distance selector, and
 * auto-analysis results for layers visible via the main sidebar.
 */

import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  IconButton,
  TextField,
  Autocomplete,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import StraightenIcon from "@mui/icons-material/Straighten";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import "./RoutePlannerPanel.css";

/** Debounced autocomplete for a location field */
const LocationAutocomplete = ({ label, value, onSelect, searchLocation, geocodeLoading, placeholder }) => {
  const [inputValue, setInputValue] = useState("");
  const [options, setOptions] = useState([]);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef(null);

  const handleInputChange = useCallback(
    (_e, newValue, reason) => {
      setInputValue(newValue);
      if (reason !== "input") return;

      clearTimeout(timerRef.current);
      if (!newValue || newValue.length < 2) {
        setOptions([]);
        return;
      }

      setSearching(true);
      timerRef.current = setTimeout(async () => {
        const results = await searchLocation(newValue);
        setOptions(results);
        setSearching(false);
      }, 300);
    },
    [searchLocation]
  );

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  return (
    <Autocomplete
      size="small"
      value={value}
      options={options}
      getOptionLabel={(opt) => (typeof opt === "string" ? opt : opt.label || "")}
      isOptionEqualToValue={(opt, val) => opt.label === val.label}
      filterOptions={(x) => x}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      onChange={(_e, newVal) => onSelect(newVal)}
      loading={searching || geocodeLoading}
      noOptionsText={inputValue.length < 2 ? "Type to search..." : "No results"}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {(searching || geocodeLoading) && <CircularProgress size={16} />}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      sx={{
        "& .MuiOutlinedInput-root": {
          fontSize: 13,
          borderRadius: "8px",
        },
      }}
    />
  );
};

const BUFFER_OPTIONS = [5, 10, 15];

const RoutePlannerPanel = ({
  origin,
  destination,
  routeGeometry,
  routeDistance,
  routeDuration,
  bufferDistance,
  featureCounts,
  analyzing,
  loading,
  geocodeLoading,
  visibleLayers,
  searchLocation,
  onSetOrigin,
  onSetDestination,
  onSwap,
  onSetBufferDistance,
  onClearRoute,
  onClose,
}) => {
  // Visible layers that have results to show
  const layersWithCounts = (visibleLayers || []).filter(
    (l) => l.collection_name && featureCounts[l.collection_name] !== undefined
  );

  return (
    <div className="rp-panel">
      {/* Header */}
      <div className="rp-header">
        <span className="rp-header-title">Route Planner</span>
        <IconButton size="small" onClick={onClose} sx={{ color: "#fff" }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>

      {/* Body */}
      <div className="rp-body">
        {/* Location inputs */}
        <div className="rp-section">
          <div className="rp-section-label">Locations</div>
          <div className="rp-locations">
            <div className="rp-location-fields">
              <LocationAutocomplete
                label="Start"
                value={origin}
                onSelect={onSetOrigin}
                searchLocation={searchLocation}
                geocodeLoading={geocodeLoading}
                placeholder="e.g. Patna"
              />
              <LocationAutocomplete
                label="Destination"
                value={destination}
                onSelect={onSetDestination}
                searchLocation={searchLocation}
                geocodeLoading={geocodeLoading}
                placeholder="e.g. Gaya"
              />
            </div>
            <Tooltip title="Swap start & destination">
              <IconButton
                className="rp-swap-btn"
                size="small"
                onClick={onSwap}
                disabled={!origin && !destination}
                sx={{
                  border: "1px solid #d0d7e2",
                  borderRadius: "8px",
                  "&:hover": { backgroundColor: "#f0f4ff" },
                }}
              >
                <SwapVertIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        {/* Route summary */}
        {routeGeometry && routeDistance && (
          <div className="rp-summary">
            <div className="rp-summary-item">
              <StraightenIcon sx={{ fontSize: 18, color: "#1565C0" }} />
              <span className="rp-summary-value">{routeDistance}</span>
              <span className="rp-summary-unit">km</span>
            </div>
            <div className="rp-summary-item">
              <AccessTimeIcon sx={{ fontSize: 18, color: "#1565C0" }} />
              <span className="rp-summary-value">{routeDuration}</span>
              <span className="rp-summary-unit">min</span>
            </div>
          </div>
        )}

        {/* Loading indicator for route fetch */}
        {loading && (
          <div className="rp-section" style={{ textAlign: "center" }}>
            <CircularProgress size={24} />
            <div style={{ fontSize: 12, color: "#7b8a9e", marginTop: 6 }}>
              Fetching route...
            </div>
          </div>
        )}

        {/* Buffer distance */}
        {routeGeometry && (
          <div className="rp-section">
            <div className="rp-section-label">Buffer Range</div>
            <div className="rp-buffer-group">
              {BUFFER_OPTIONS.map((km) => (
                <button
                  key={km}
                  className={`rp-buffer-btn${bufferDistance === km ? " active" : ""}`}
                  onClick={() => onSetBufferDistance(km)}
                >
                  {km} km
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results — auto-shows for layers enabled via sidebar */}
        {routeGeometry && layersWithCounts.length > 0 && (
          <div className="rp-section">
            <div className="rp-section-label">Features in Buffer</div>
            {analyzing ? (
              <div className="rp-analyzing">
                <CircularProgress size={14} />
                <span>Analyzing features...</span>
              </div>
            ) : (
              <div className="rp-results">
                {layersWithCounts.map((sl) => {
                  const cn = sl.collection_name;
                  const color = sl.line_color || sl.fill_color || sl.asset_icon_colour || "#1a73e8";
                  const name = sl.layer || cn;
                  const count = featureCounts[cn] ?? 0;
                  return (
                    <div key={cn} className="rp-result-row">
                      <div className="rp-result-dot" style={{ backgroundColor: color }} />
                      <span className="rp-result-name">{name}</span>
                      <span className="rp-result-count">{count.toLocaleString("en-IN")}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Hint to add layers */}
        {routeGeometry && !loading && layersWithCounts.length === 0 && (
          <div className="rp-empty">
            Open the layer menu (hamburger icon) and enable layers to see feature counts within the buffer zone.
          </div>
        )}

        {/* Empty state */}
        {!routeGeometry && !loading && (
          <div className="rp-empty">
            Search for a start and destination location above to plan a route and analyze nearby features.
          </div>
        )}
      </div>

      {/* Clear button */}
      {routeGeometry && (
        <button className="rp-clear-btn" onClick={onClearRoute}>
          Clear Route
        </button>
      )}
    </div>
  );
};

export default RoutePlannerPanel;
