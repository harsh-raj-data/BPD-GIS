/**
 * HeaderFilterDropdown -- "Filter" button that opens a popover with
 * 4 cascading Autocomplete dropdowns (District -> Block -> Panchayat -> Village)
 * and a Reset button.
 */

import React, { useState } from "react";
import {
  Button,
  Popover,
  Autocomplete,
  TextField,
  CircularProgress,
  Box,
  Typography,
} from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import GridViewIcon from "@mui/icons-material/GridView";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import HolidayVillageIcon from "@mui/icons-material/HolidayVillage";

const LEVELS = [
  { key: "district", label: "District", icon: LocationOnIcon, color: "#0066cc" },
  { key: "block", label: "Block", icon: GridViewIcon, color: "#7c3aed" },
  { key: "panchayat", label: "Panchayat", icon: AccountTreeIcon, color: "#059669" },
  { key: "village", label: "Village", icon: HolidayVillageIcon, color: "#d97706" },
];

const HeaderFilterDropdown = ({ selections, options, loading, onSelect, onReset }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const hasSelection = Object.values(selections).some(Boolean);
  const activeCount = Object.values(selections).filter(Boolean).length;

  return (
    <>
      <Button
        size="small"
        aria-label="Open boundary filter"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        startIcon={<FilterListIcon sx={{ fontSize: "18px !important" }} />}
        sx={{
          textTransform: "none",
          color: hasSelection ? "#0066cc" : "#4a5568",
          fontFamily: "Montserrat, sans-serif",
          fontWeight: 600,
          fontSize: "12px",
          minWidth: "auto",
          whiteSpace: "nowrap",
          border: hasSelection ? "1.5px solid #0066cc" : "1.5px solid #e2e8f0",
          borderRadius: "8px",
          padding: "4px 12px",
          backgroundColor: hasSelection ? "rgba(0,102,204,0.06)" : "transparent",
          transition: "all 0.2s ease",
          "&:hover": {
            backgroundColor: hasSelection ? "rgba(0,102,204,0.1)" : "rgba(0,0,0,0.03)",
            borderColor: "#0066cc",
          },
        }}
      >
        Filter
        {activeCount > 0 && (
          <Box sx={{
            ml: 0.8, px: 0.8, py: 0.1,
            borderRadius: "4px",
            backgroundColor: "#0066cc",
            color: "#fff",
            fontSize: "10px",
            fontWeight: 700,
            lineHeight: "16px",
            minWidth: "16px",
            textAlign: "center",
          }}>
            {activeCount}
          </Box>
        )}
      </Button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              mt: 1, p: 0,
              width: 340,
              borderRadius: "16px",
              boxShadow: "0 16px 48px rgba(0,30,80,0.12), 0 2px 8px rgba(0,30,80,0.06)",
              border: "1px solid #edf0f5",
              overflow: "hidden",
            },
          },
        }}
      >
        {/* Header */}
        <Box sx={{
          px: 2.5, py: 2,
          background: "linear-gradient(135deg, #f8faff 0%, #f0f4ff 100%)",
          borderBottom: "1px solid #edf0f5",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box sx={{
              width: 28, height: 28, borderRadius: "8px",
              backgroundColor: "#0066cc",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <FilterListIcon sx={{ fontSize: 16, color: "#fff" }} />
            </Box>
            <Box>
              <Typography sx={{
                fontFamily: "Montserrat, sans-serif",
                fontWeight: 700, fontSize: "13px",
                color: "#1a1a2e", lineHeight: 1.2,
              }}>
                Boundary Filter
              </Typography>
              <Typography sx={{
                fontFamily: "Montserrat, sans-serif",
                fontSize: "10px", color: "#94a3b8",
              }}>
                Zoom to a specific area
              </Typography>
            </Box>
          </Box>
          {hasSelection && (
            <Button
              size="small"
              aria-label="Reset filters"
              startIcon={<RestartAltIcon sx={{ fontSize: "16px !important" }} />}
              onClick={() => { onReset(); setAnchorEl(null); }}
              sx={{
                textTransform: "none",
                color: "#ef4444",
                fontSize: "11px",
                fontWeight: 600,
                fontFamily: "Montserrat, sans-serif",
                borderRadius: "6px",
                px: 1, minWidth: "auto",
                "&:hover": { backgroundColor: "rgba(239,68,68,0.06)" },
              }}
            >
              Reset
            </Button>
          )}
        </Box>

        {/* Filter fields */}
        <Box sx={{ px: 2.5, py: 2.5 }}>
          {LEVELS.map((level, idx) => {
            const parentLevel = idx > 0 ? LEVELS[idx - 1] : null;
            const disabled = parentLevel ? !selections[parentLevel.key] : false;
            const levelOptions = options[level.key] || [];
            const isLoading = loading?.[level.key] || false;
            const hasValue = Boolean(selections[level.key]);
            const LevelIcon = level.icon;

            return (
              <Box key={level.key} sx={{
                display: "flex", alignItems: "flex-start", gap: 1.5,
                mb: idx < LEVELS.length - 1 ? 2 : 0,
                opacity: disabled ? 0.4 : 1,
                transition: "opacity 0.2s ease",
              }}>
                {/* Step indicator */}
                <Box sx={{
                  display: "flex", flexDirection: "column", alignItems: "center",
                  pt: "8px", flexShrink: 0,
                }}>
                  <Box sx={{
                    width: 26, height: 26, borderRadius: "7px",
                    backgroundColor: hasValue ? level.color : disabled ? "#e2e8f0" : "#f5f7fa",
                    border: hasValue ? "none" : `1.5px solid ${disabled ? "#e2e8f0" : "#cbd5e1"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.2s ease",
                  }}>
                    <LevelIcon sx={{ fontSize: 14, color: hasValue ? "#fff" : "#94a3b8" }} />
                  </Box>
                  {idx < LEVELS.length - 1 && (
                    <Box sx={{
                      width: "1.5px", height: 20, mt: 0.5,
                      backgroundColor: hasValue ? level.color : "#e2e8f0",
                      borderRadius: "1px",
                      transition: "background-color 0.2s ease",
                    }} />
                  )}
                </Box>

                {/* Autocomplete */}
                <Box sx={{ flex: 1 }}>
                  <Autocomplete
                    size="small"
                    options={levelOptions}
                    value={selections[level.key] || null}
                    disabled={disabled}
                    loading={isLoading}
                    onChange={(_, value) => onSelect(level.key, value)}
                    getOptionLabel={(opt) => String(opt)}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label={level.label}
                        variant="outlined"
                        size="small"
                        InputProps={{
                          ...params.InputProps,
                          style: { fontSize: 13, fontFamily: "Montserrat, sans-serif" },
                          endAdornment: (
                            <>
                              {isLoading ? <CircularProgress size={16} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          ),
                        }}
                        InputLabelProps={{
                          style: { fontSize: 12, fontFamily: "Montserrat, sans-serif", fontWeight: 500 },
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: "10px",
                            backgroundColor: "#fff",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: hasValue ? `${level.color}40` : "#e2e8f0",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: level.color,
                            },
                            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                              borderColor: level.color,
                              borderWidth: "1.5px",
                            },
                          },
                          "& .MuiInputLabel-root.Mui-focused": {
                            color: level.color,
                          },
                        }}
                      />
                    )}
                  />
                </Box>
              </Box>
            );
          })}
        </Box>
      </Popover>
    </>
  );
};

export default HeaderFilterDropdown;
