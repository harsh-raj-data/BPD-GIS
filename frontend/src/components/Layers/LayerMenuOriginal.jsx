import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  Typography,
  IconButton,
  InputBase,
  List,
  ListItem,
  ListItemText,
  Collapse,
  Checkbox,
  FormControlLabel,
  Button,
  Chip,
  Icon,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CheckIcon from "@mui/icons-material/Check";
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule";
import MapIcon from "@mui/icons-material/Map";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import ChildCareIcon from "@mui/icons-material/ChildCare";
import fill from "../../assets/images/polygon-shape.svg";

const defaultIcon = MapIcon;

const departmentIcons = {
  "Road Construction Department, Bihar": DirectionsCarIcon,
  "Social Welfare Department, Bihar": ChildCareIcon,
};

const DEPT_COLORS = {
  "Road Construction Department, Bihar": "#0066cc",
  "Social Welfare Department, Bihar": "#e91e63",
};

const LayerMenuOriginal = ({
  isOpen,
  onClose,
  departments,
  visibleLayers,
  onLayerToggle,
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [currentDepartment, setCurrentDepartment] = useState(null);
  const [departmentLayers, setDepartmentLayers] = useState([]);
  const [isAllLayersSelected, setIsAllLayersSelected] = useState(false);
  const [isViewAllOpen, setIsViewAllOpen] = useState(false);
  const searchInputRef = useRef(null);

  const handleResize = useCallback(() => {
    setIsMobile(window.innerWidth <= 768);
  }, []);

  useEffect(() => {
    let timer;
    const debouncedResize = () => {
      clearTimeout(timer);
      timer = setTimeout(handleResize, 150);
    };
    window.addEventListener("resize", debouncedResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", debouncedResize);
    };
  }, [handleResize]);

  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  const handleSearchIconClick = () => {
    setIsSearchOpen(!isSearchOpen);
    if (!isSearchOpen) {
      setSearchTerm("");
      setSearchResults(null);
    }
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
  };

  const handleDepartmentClick = (dept) => {
    if (currentDepartment?.id === dept.id) {
      setCurrentDepartment(null);
    } else {
      setCurrentDepartment(dept);
    }
  };

  const handleDepartmentCheckboxClick = (dept) => {
    const isChecked = departmentLayers.includes(dept.id);
    if (isChecked) {
      setDepartmentLayers(departmentLayers.filter((id) => id !== dept.id));
      const deptSubLayers = dept.layers?.flatMap((layer) => layer.subLayers || []) || [];
      deptSubLayers.forEach((subLayer) => {
        if (visibleLayers.some((vl) => vl.id === subLayer.id)) {
          onLayerToggle(subLayer);
        }
      });
    } else {
      setDepartmentLayers([...departmentLayers, dept.id]);
      const deptSubLayers = dept.layers?.flatMap((layer) => layer.subLayers || []) || [];
      deptSubLayers.forEach((subLayer) => {
        if (!visibleLayers.some((vl) => vl.id === subLayer.id)) {
          onLayerToggle(subLayer);
        }
      });
    }
  };

  const handleSubLayerCardClick = (sublayer) => {
    onLayerToggle(sublayer);
  };

  const handleSelectAll = () => {
    if (isAllLayersSelected) {
      visibleLayers.forEach((layer) => onLayerToggle(layer));
      setDepartmentLayers([]);
      setIsAllLayersSelected(false);
    } else {
      departments.forEach((dept) => {
        const deptSubLayers = dept.layers?.flatMap((layer) => layer.subLayers || []) || [];
        deptSubLayers.forEach((subLayer) => {
          if (!visibleLayers.some((vl) => vl.id === subLayer.id)) {
            onLayerToggle(subLayer);
          }
        });
      });
      setDepartmentLayers(departments.map((d) => d.id));
      setIsAllLayersSelected(true);
    }
  };

  const deselectAllLayers = () => {
    visibleLayers.forEach((layer) => onLayerToggle(layer));
  };

  const getSubLayerIcon = (sublayer) => {
    if (sublayer.layer_type === "line") {
      return (
        <HorizontalRuleIcon
          sx={{ width: "14px", height: "14px", color: sublayer.asset_icon_colour || "#0066cc" }}
        />
      );
    } else if (sublayer.layer_type === "fill") {
      return (
        <img src={fill} alt="Fill" style={{ width: "14px", height: "14px" }} />
      );
    } else if (sublayer.layer_type === "circle") {
      return (
        <Box sx={{
          width: "10px", height: "10px",
          borderRadius: "50%",
          backgroundColor: sublayer.asset_icon_colour || "#0066cc",
        }} />
      );
    }
    return null;
  };

  const subLayerList = currentDepartment?.layers?.flatMap((layer) => layer.subLayers || []) || [];

  if (!isOpen) return null;

  return (
    <Box
      sx={{
        position: "fixed",
        top: isMobile ? 0 : "50px",
        left: 0,
        width: isMobile ? "100vw" : "320px",
        height: isMobile ? "100vh" : "calc(100vh - 50px)",
        background: "#ffffff",
        zIndex: 2000,
        boxShadow: "4px 0 20px rgba(0,30,80,0.06)",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Montserrat, sans-serif",
        overflow: "hidden",
        borderRight: "1px solid #edf0f5",
      }}
    >
      {/* Sidebar header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2, py: 1.5,
          borderBottom: "1px solid #edf0f5",
          flexShrink: 0,
        }}
      >
        <Typography sx={{ fontSize: "14px", fontWeight: 700, color: "#1a1a2e", letterSpacing: "0.3px" }}>
          Layers
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          {/* Search */}
          <Box
            sx={{
              display: "flex", alignItems: "center",
              backgroundColor: isSearchOpen ? "#f5f7fa" : "transparent",
              borderRadius: "8px",
              px: isSearchOpen ? 1.5 : 0,
              transition: "all 0.25s ease",
              width: isSearchOpen ? "160px" : "auto",
            }}
          >
            <IconButton
              size="small"
              aria-label="Search layers"
              onClick={handleSearchIconClick}
              sx={{ color: "#64748b", p: "5px" }}
            >
              <SearchIcon sx={{ fontSize: 20 }} />
            </IconButton>
            {isSearchOpen && (
              <Box sx={{ display: "flex", alignItems: "center", flex: 1 }}>
                <InputBase
                  inputRef={searchInputRef}
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  sx={{ flex: 1, fontSize: "13px", color: "#1a1a2e" }}
                />
                {searchTerm && (
                  <IconButton
                    aria-label="Clear search"
                    onClick={() => { setSearchTerm(""); setSearchResults(null); setIsSearchOpen(false); }}
                    size="small"
                    sx={{ color: "#94a3b8", p: "4px" }}
                  >
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                )}
              </Box>
            )}
          </Box>
          {/* Close */}
          <IconButton
            size="small"
            aria-label="Close layer menu"
            onClick={onClose}
            sx={{ color: "#94a3b8", p: "5px", "&:hover": { color: "#1a1a2e", backgroundColor: "#f5f7fa" } }}
          >
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>
      </Box>

      {/* Scrollable body */}
      <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>

        {/* Select all + active layers */}
        <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #edf0f5" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={isAllLayersSelected}
                  onChange={handleSelectAll}
                  size="small"
                  sx={{
                    color: "#cbd5e1",
                    "&.Mui-checked": { color: "#0066cc" },
                    p: "4px",
                  }}
                />
              }
              label={
                <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
                  {isAllLayersSelected ? "Deselect All" : "Select All Layers"}
                </Typography>
              }
              sx={{ ml: 0 }}
            />
            <Button
              size="small"
              variant="text"
              sx={{
                color: "#0066cc", textTransform: "none",
                fontSize: "12px", fontWeight: 600,
                minWidth: "auto", p: "2px 8px",
                borderRadius: "6px",
                "&:hover": { backgroundColor: "#f0f4ff" },
              }}
              onClick={() => { deselectAllLayers(); setIsAllLayersSelected(false); setDepartmentLayers([]); }}
            >
              Clear All
            </Button>
          </Box>

          {visibleLayers.length > 0 ? (
            <Box sx={{ mt: 1, maxHeight: isViewAllOpen ? "140px" : "auto", overflowY: isViewAllOpen ? "auto" : "hidden" }}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {(isViewAllOpen ? visibleLayers : visibleLayers.slice(0, 3)).map((layer) => (
                  <Chip
                    key={layer.collection_name}
                    label={layer.layer}
                    size="small"
                    sx={{
                      borderRadius: "6px",
                      backgroundColor: "#f0f4ff",
                      color: "#0066cc",
                      height: "26px",
                      border: "1px solid rgba(0,102,204,0.1)",
                      "& .MuiChip-label": { px: 1, fontSize: "11px", fontWeight: 600 },
                      "& .MuiChip-deleteIcon": { color: "#0066cc", fontSize: "16px", "&:hover": { color: "#004499" } },
                    }}
                    onDelete={() => handleSubLayerCardClick(layer)}
                  />
                ))}
                {!isViewAllOpen && visibleLayers.length > 3 && (
                  <Chip
                    label={`+${visibleLayers.length - 3} more`}
                    size="small"
                    onClick={() => setIsViewAllOpen(true)}
                    sx={{
                      borderRadius: "6px", backgroundColor: "#edf0f5",
                      color: "#64748b", height: "26px", cursor: "pointer",
                      "& .MuiChip-label": { px: 1, fontSize: "11px", fontWeight: 600 },
                    }}
                  />
                )}
                {isViewAllOpen && (
                  <Chip
                    label="less"
                    size="small"
                    onClick={() => setIsViewAllOpen(false)}
                    sx={{
                      borderRadius: "6px", backgroundColor: "#edf0f5",
                      color: "#64748b", height: "26px", cursor: "pointer",
                      "& .MuiChip-label": { px: 1, fontSize: "11px", fontWeight: 600 },
                    }}
                  />
                )}
              </Box>
            </Box>
          ) : (
            <Typography sx={{ color: "#94a3b8", fontSize: "12px", mt: 0.5 }}>
              No layers selected
            </Typography>
          )}
        </Box>

        {/* Departments */}
        <Box sx={{ px: 1.5, pt: 2, pb: 3 }}>
          <Typography sx={{
            fontSize: "10px", fontWeight: 700, color: "#94a3b8",
            textTransform: "uppercase", letterSpacing: "1.5px",
            px: 0.5, mb: 1.5,
          }}>
            Departments
          </Typography>

          <List disablePadding sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {departments?.map((dept) => {
              const DepartmentIcon = departmentIcons[dept.department] || defaultIcon;
              const isChecked = departmentLayers.includes(dept.id);
              const isExpanded = dept.id === currentDepartment?.id;
              const accentColor = DEPT_COLORS[dept.department] || "#0066cc";

              return (
                <React.Fragment key={dept.id}>
                  <Box sx={{
                    borderRadius: "10px",
                    border: isExpanded ? `1px solid ${accentColor}20` : "1px solid transparent",
                    backgroundColor: isExpanded ? `${accentColor}06` : "transparent",
                    transition: "all 0.2s ease",
                    overflow: "hidden",
                  }}>
                    <ListItem
                      disablePadding
                      button
                      onClick={() => handleDepartmentClick(dept)}
                      sx={{
                        borderRadius: "10px",
                        px: 1.5, py: 1,
                        "&:hover": { backgroundColor: `${accentColor}08` },
                      }}
                    >
                      {/* Icon */}
                      <Box sx={{
                        position: "relative",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        width: 32, height: 32, mr: 1.5, flexShrink: 0,
                      }}>
                        {!isChecked ? (
                          <Box sx={{
                            width: 32, height: 32,
                            borderRadius: "8px",
                            backgroundColor: accentColor,
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            <Icon
                              component={DepartmentIcon}
                              aria-label={`Toggle ${dept.department || "department"}`}
                              role="checkbox"
                              aria-checked={isChecked}
                              onClick={(e) => { e.stopPropagation(); handleDepartmentCheckboxClick(dept); }}
                              sx={{ fontSize: 18, color: "#fff", cursor: "pointer" }}
                            />
                          </Box>
                        ) : (
                          <Box sx={{
                            width: 32, height: 32,
                            borderRadius: "8px",
                            backgroundColor: `${accentColor}15`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            <Icon
                              component={CheckCircleIcon}
                              aria-label={`Toggle ${dept.department || "department"}`}
                              role="checkbox"
                              aria-checked={isChecked}
                              onClick={(e) => { e.stopPropagation(); handleDepartmentCheckboxClick(dept); }}
                              sx={{ fontSize: 22, color: accentColor, cursor: "pointer" }}
                            />
                          </Box>
                        )}
                      </Box>

                      <ListItemText
                        primary={dept.department || "Unnamed Department"}
                        primaryTypographyProps={{
                          fontSize: "13px",
                          fontWeight: 600,
                          color: "#1e293b",
                          lineHeight: 1.3,
                        }}
                      />
                      {isExpanded ? (
                        <ExpandMoreIcon sx={{ color: "#94a3b8", fontSize: 20 }} />
                      ) : (
                        <ChevronRightIcon sx={{ color: "#cbd5e1", fontSize: 20 }} />
                      )}
                    </ListItem>

                    {/* Sub-layers */}
                    {isExpanded && (
                      <Collapse in timeout="auto" unmountOnExit>
                        <List component="div" disablePadding sx={{ px: 1, pb: 1 }}>
                          {subLayerList.map((sublayer) => {
                            const isSubLayerChecked = visibleLayers.some((vl) => vl.id === sublayer.id);
                            const subLayerIcon = getSubLayerIcon(sublayer);

                            return (
                              <ListItem
                                key={sublayer.id}
                                button
                                onClick={(e) => { e.stopPropagation(); handleSubLayerCardClick(sublayer); }}
                                sx={{
                                  py: 0.8, px: 1.5, ml: 4,
                                  borderRadius: "8px",
                                  borderLeft: isSubLayerChecked
                                    ? `2px solid ${sublayer.asset_icon_colour || accentColor}`
                                    : "2px solid transparent",
                                  backgroundColor: isSubLayerChecked ? `${accentColor}06` : "transparent",
                                  "&:hover": { backgroundColor: "#f5f7fa" },
                                  transition: "all 0.15s ease",
                                }}
                              >
                                <Box sx={{
                                  width: 22, height: 22,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  mr: 1,
                                }}>
                                  {subLayerIcon}
                                </Box>
                                <ListItemText
                                  primary={sublayer.layer}
                                  primaryTypographyProps={{
                                    fontSize: "12px",
                                    fontWeight: isSubLayerChecked ? 600 : 400,
                                    color: isSubLayerChecked ? "#1e293b" : "#64748b",
                                  }}
                                />
                                {isSubLayerChecked && (
                                  <Box sx={{
                                    width: 20, height: 20,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    backgroundColor: accentColor,
                                    borderRadius: "5px",
                                  }}>
                                    <CheckIcon sx={{ color: "#fff", fontSize: 14 }} />
                                  </Box>
                                )}
                              </ListItem>
                            );
                          })}
                        </List>
                      </Collapse>
                    )}
                  </Box>
                </React.Fragment>
              );
            })}
          </List>
        </Box>
      </Box>
    </Box>
  );
};

export default LayerMenuOriginal;
