/**
 * HeaderFilterDropdown — "Filter" button that opens a popover with
 * 4 cascading Autocomplete dropdowns (District → Block → Panchayat → Village)
 * and a Reset button.
 */

import React, { useState } from "react";
import {
  Button,
  Popover,
  Autocomplete,
  TextField,
  IconButton,
  Tooltip,
  CircularProgress,
  Box,
} from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

const LEVELS = [
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "panchayat", label: "Panchayat" },
  { key: "village", label: "Village" },
];

const HeaderFilterDropdown = ({ selections, options, loading, onSelect, onReset }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const hasSelection = Object.values(selections).some(Boolean);

  return (
    <>
      <Button
        size="small"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        startIcon={<FilterListIcon />}
        sx={{
          textTransform: "none",
          color: hasSelection ? "#1a73e8" : "#333",
          fontFamily: "Montserrat, sans-serif",
          fontWeight: 600,
          fontSize: "13px",
          minWidth: "auto",
          whiteSpace: "nowrap",
          border: hasSelection ? "1px solid #1a73e8" : "1px solid #ccc",
          borderRadius: "6px",
          padding: "2px 10px",
          backgroundColor: hasSelection ? "#e8f0fe" : "transparent",
          "&:hover": { backgroundColor: hasSelection ? "#d2e3fc" : "#f5f5f5" },
        }}
      >
        Filter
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
              mt: 1,
              p: 2,
              width: 300,
              borderRadius: "12px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
            },
          },
        }}
      >
        {LEVELS.map((level, idx) => {
          const parentLevel = idx > 0 ? LEVELS[idx - 1] : null;
          const disabled = parentLevel ? !selections[parentLevel.key] : false;
          const levelOptions = options[level.key] || [];
          const isLoading = loading[level.key] || false;

          return (
            <Autocomplete
              key={level.key}
              size="small"
              options={levelOptions}
              value={selections[level.key] || null}
              disabled={disabled}
              loading={isLoading}
              onChange={(_, value) => onSelect(level.key, value)}
              getOptionLabel={(opt) => String(opt)}
              isOptionEqualToValue={(opt, val) => opt === val}
              sx={{ mb: idx < LEVELS.length - 1 ? 1.5 : 0 }}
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
                    style: { fontSize: 13, fontFamily: "Montserrat, sans-serif" },
                  }}
                />
              )}
            />
          );
        })}

        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 1.5 }}>
          <Tooltip title="Reset filters">
            <IconButton
              size="small"
              onClick={() => {
                onReset();
                setAnchorEl(null);
              }}
              sx={{ color: "#666", "&:hover": { color: "#d32f2f" } }}
            >
              <RestartAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Popover>
    </>
  );
};

export default HeaderFilterDropdown;
