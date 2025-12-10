import React, { useState, useEffect, useRef } from "react";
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
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CheckIcon from "@mui/icons-material/Check";
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule";
import MapIcon from "@mui/icons-material/Map";
import BusinessIcon from "@mui/icons-material/Business";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import ConstructionIcon from "@mui/icons-material/Construction";
import WaterIcon from "@mui/icons-material/Water";
import LandscapeIcon from "@mui/icons-material/Landscape";
import WarningIcon from "@mui/icons-material/Warning";
import AgricultureIcon from "@mui/icons-material/Agriculture";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import OpacityIcon from "@mui/icons-material/Opacity";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import Diversity3OutlinedIcon from "@mui/icons-material/Diversity3Outlined";
import AssuredWorkloadOutlinedIcon from "@mui/icons-material/AssuredWorkloadOutlined";
import fill from "../../assets/images/polygon-shape.svg";

const defaultIcon = MapIcon;

const departmentIcons = {
  "Bihar Overview": MapIcon,
  "Industry Department, Bihar": BusinessIcon,
  "Road Construction Department, Bihar": DirectionsCarIcon,
  "Rural Works Department, Bihar": ConstructionIcon,
  "Water Resources Department, Bihar": WaterIcon,
  "Mines Department, Bihar": LandscapeIcon,
  "Disaster Management Department, Bihar": WarningIcon,
  "Rural Development Department, Bihar": AgricultureIcon,
  "Electricity Department, Bihar": FlashOnIcon,
  "Minor Irrigation Department, Bihar": OpacityIcon,
  "Health Department, Bihar": LocalHospitalIcon,
  "Youth, Arts & Culture Department, Bihar": Diversity3OutlinedIcon,
  "Law Department, Bihar": AssuredWorkloadOutlinedIcon,
  "Education Department, Bihar": AccountBalanceOutlinedIcon,
};

const LayerMenuOriginal = ({
  isOpen,
  onClose,
  departments,
  visibleLayers,
  onLayerToggle,
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [is1080x1920, setIs1080x1920] = useState(
    window.innerWidth === 1080 && window.innerHeight === 1920
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [currentDepartment, setCurrentDepartment] = useState(null);
  const [departmentLayers, setDepartmentLayers] = useState([]);
  const [isAllLayersSelected, setIsAllLayersSelected] = useState(false);
  const [isViewAllOpen, setIsViewAllOpen] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      setIs1080x1920(
        window.innerWidth === 1080 && window.innerHeight === 1920
      );
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
    // Implement search logic here if needed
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
      // Deselect all layers in this department
      const deptSubLayers = dept.layers?.flatMap((layer) => layer.subLayers || []) || [];
      deptSubLayers.forEach((subLayer) => {
        if (visibleLayers.some((vl) => vl.id === subLayer.id)) {
          onLayerToggle(subLayer);
        }
      });
    } else {
      setDepartmentLayers([...departmentLayers, dept.id]);
      // Select all layers in this department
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
      // Deselect all
      visibleLayers.forEach((layer) => onLayerToggle(layer));
      setDepartmentLayers([]);
      setIsAllLayersSelected(false);
    } else {
      // Select all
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
          sx={{
            width: is1080x1920 ? "20px" : "12px",
            height: is1080x1920 ? "20px" : "12px",
            color: sublayer.asset_icon_colour || "#1a73e8",
          }}
        />
      );
    } else if (sublayer.layer_type === "fill") {
      return (
        <img
          src={fill}
          alt="Fill Layer"
          style={{
            width: is1080x1920 ? "20px" : "12px",
            height: is1080x1920 ? "20px" : "12px",
          }}
        />
      );
    } else if (sublayer.layer_type === "circle") {
      return (
        <Box
          sx={{
            width: is1080x1920 ? "16px" : "8px",
            height: is1080x1920 ? "16px" : "8px",
            borderRadius: "50%",
            backgroundColor: sublayer.asset_icon_colour || "#1a73e8",
          }}
        />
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
        top: is1080x1920 ? "768px" : 0,
        left: 0,
        width: is1080x1920 ? "640px" : { xs: "320px", md: "360px" },
        height: is1080x1920 ? "60vh" : "100vh",
        backgroundColor: "#fff",
        zIndex: 2000,
        boxShadow:
          "0 15px 20px -8px rgba(0,0,0,0.2), 0 30px 40px 4px rgba(0,0,0,0.14), 0 12px 60px 8px rgba(0,0,0,0.12)",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Montserrat, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "3px solid #e0e0e0",
          padding: is1080x1920 ? "24px 32px" : "12px 16px",
          backgroundColor: "#fff",
          flexShrink: 0,
        }}
      >
        <Typography
          variant="h6"
          sx={{
            fontSize: is1080x1920 ? "28px" : "16px",
            fontWeight: 700,
            color: "#202124",
          }}
        >
          {process.env.REACT_APP_MENU_TITLE || "BIPARD GIS"}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              backgroundColor: isSearchOpen ? "#f1f3f4" : "transparent",
              borderRadius: "40px",
              padding: isSearchOpen
                ? is1080x1920
                  ? "0 24px"
                  : "0 12px"
                : is1080x1920
                ? "16px"
                : "8px",
              transition: "all 0.3s",
              width: isSearchOpen
                ? is1080x1920
                  ? "320px"
                  : "180px"
                : "auto",
            }}
          >
            <IconButton
              size="small"
              onClick={handleSearchIconClick}
              sx={{
                color: "#5f6368",
                padding: is1080x1920 ? "16px" : "8px",
              }}
            >
              <SearchIcon fontSize={is1080x1920 ? "large" : "small"} />
            </IconButton>
            {isSearchOpen && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  width: "100%",
                }}
              >
                <InputBase
                  inputRef={searchInputRef}
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  sx={{
                    ml: 1,
                    flex: 1,
                    fontSize: is1080x1920 ? "24px" : "14px",
                    color: "#202124",
                  }}
                />
                {searchTerm && (
                  <IconButton
                    onClick={() => {
                      setSearchTerm("");
                      setSearchResults(null);
                      setIsSearchOpen(false);
                    }}
                    size="small"
                    sx={{
                      color: "#5f6368",
                      ml: 1,
                      padding: is1080x1920 ? "16px" : "8px",
                    }}
                  >
                    <CloseIcon fontSize={is1080x1920 ? "large" : "small"} />
                  </IconButton>
                )}
              </div>
            )}
          </Box>
          <IconButton
            size="small"
            onClick={onClose}
            sx={{
              color: "#5f6368",
              ml: 1,
              padding: is1080x1920 ? "16px" : "8px",
            }}
          >
            <CloseIcon fontSize={is1080x1920 ? "large" : "small"} />
          </IconButton>
        </Box>
      </Box>

      {/* Scrollable container */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {/* All layers checkbox and visible layers */}
        <Box
          sx={{
            padding: is1080x1920 ? "24px 32px" : "12px 16px",
            borderBottom: "3px solid #e0e0e0",
            backgroundColor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={isAllLayersSelected}
                  onChange={handleSelectAll}
                  sx={{
                    color: "#5f6368",
                    "&.Mui-checked": {
                      color: "#1a73e8",
                    },
                    "& .MuiSvgIcon-root": {
                      fontSize: is1080x1920 ? "36px" : "24px",
                    },
                  }}
                />
              }
              label={
                <Typography
                  sx={{
                    fontSize: is1080x1920 ? "24px" : "14px",
                    fontWeight: 500,
                    color: "#202124",
                    fontFamily: "Montserrat, sans-serif",
                  }}
                >
                  {isAllLayersSelected
                    ? "Deselect All Layers"
                    : "Select All Layers"}
                </Typography>
              }
            />
            <Button
              size="small"
              variant="text"
              sx={{
                color: "#1a73e8",
                textTransform: "none",
                fontSize: is1080x1920 ? "24px" : "14px",
                minWidth: "auto",
                padding: is1080x1920 ? "4px 16px" : "2px 8px",
                fontFamily: "Montserrat, sans-serif",
              }}
              onClick={() => {
                deselectAllLayers();
                setIsAllLayersSelected(false);
                setDepartmentLayers([]);
              }}
            >
              Clear All
            </Button>
          </Box>

          {visibleLayers.length > 0 ? (
            <Box
              sx={{
                marginTop: is1080x1920 ? "16px" : "8px",
                maxHeight: is1080x1920 ? "240px" : "120px",
                overflowY: isViewAllOpen ? "auto" : "hidden",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: is1080x1920 ? "16px" : "8px",
                }}
              >
                {(isViewAllOpen
                  ? visibleLayers
                  : visibleLayers.slice(0, 3)
                ).map((layer) => (
                  <Chip
                    key={layer.collection_name}
                    label={layer.layer}
                    size="small"
                    sx={{
                      borderRadius: "32px",
                      backgroundColor: "#e8f0fe",
                      color: "#1a73e8",
                      height: is1080x1920 ? "48px" : "34px",
                      "& .MuiChip-label": {
                        paddingLeft: is1080x1920 ? "16px" : "8px",
                        paddingRight: is1080x1920 ? "16px" : "8px",
                        fontSize: is1080x1920 ? "20px" : "14px",
                        fontFamily: "Montserrat, sans-serif",
                      },
                      "& .MuiChip-deleteIcon": {
                        color: "#1a73e8",
                        fontSize: is1080x1920 ? "24px" : "18px",
                      },
                    }}
                    onDelete={() => handleSubLayerCardClick(layer)}
                  />
                ))}
                {!isViewAllOpen && visibleLayers.length > 4 && (
                  <Chip
                    label={`View All (${visibleLayers.length})`}
                    size="small"
                    onClick={() => setIsViewAllOpen(true)}
                    sx={{
                      borderRadius: "32px",
                      backgroundColor: "#e8f0fe",
                      color: "#1a73e8",
                      height: is1080x1920 ? "48px" : "34px",
                      "& .MuiChip-label": {
                        paddingLeft: is1080x1920 ? "16px" : "8px",
                        paddingRight: is1080x1920 ? "16px" : "8px",
                        fontSize: is1080x1920 ? "20px" : "14px",
                        fontFamily: "Montserrat, sans-serif",
                      },
                    }}
                  />
                )}
                {isViewAllOpen && (
                  <Chip
                    label="view less"
                    size="small"
                    onClick={() => setIsViewAllOpen(false)}
                    sx={{
                      borderRadius: "32px",
                      backgroundColor: "#E9ECEE",
                      color: "#5f6368",
                      height: is1080x1920 ? "48px" : "28px",
                      "& .MuiChip-label": {
                        paddingLeft: is1080x1920 ? "16px" : "8px",
                        paddingRight: is1080x1920 ? "16px" : "8px",
                        fontSize: is1080x1920 ? "20px" : "14px",
                        fontFamily: "Montserrat, sans-serif",
                      },
                    }}
                  />
                )}
              </Box>
            </Box>
          ) : (
            <Typography
              variant="body2"
              sx={{
                color: "#5f6368",
                fontSize: is1080x1920 ? "24px" : "14px",
                marginTop: is1080x1920 ? "16px" : "8px",
                fontFamily: "Montserrat, sans-serif",
              }}
            >
              No layers selected
            </Typography>
          )}
        </Box>

        {/* Departments section */}
        <Box
          sx={{
            padding: is1080x1920 ? "24px 32px 48px" : "12px 16px 24px",
            backgroundColor: "#fff",
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontSize: is1080x1920 ? "24px" : "14px",
              color: "#202124",
              fontWeight: 500,
              marginBottom: is1080x1920 ? "24px" : "12px",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              fontFamily: "Montserrat, sans-serif",
            }}
          >
            Departments
          </Typography>

          <List disablePadding>
            {departments?.map((dept, index) => {
              const DepartmentIcon =
                departmentIcons[dept.department] || defaultIcon;
              const isChecked = departmentLayers.includes(dept.id);
              return (
                <React.Fragment key={dept.id || index}>
                  <Box sx={{ marginBottom: is1080x1920 ? "8px" : "4px" }}>
                    <ListItem
                      disablePadding
                      button
                      onClick={() => handleDepartmentClick(dept)}
                      selected={dept.id === currentDepartment?.id}
                      sx={{
                        borderRadius: "16px",
                        backgroundColor:
                          dept.id === currentDepartment?.id
                            ? "#e8f0fe"
                            : "transparent",
                        "&:hover": {
                          backgroundColor:
                            dept.id === currentDepartment?.id
                              ? "#d2e3fc"
                              : "#f1f3f4",
                        },
                        padding: is1080x1920 ? "16px 24px" : "8px 12px",
                      }}
                    >
                      <Box
                        sx={{
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: is1080x1920 ? "32px" : "24px",
                          height: is1080x1920 ? "32px" : "24px",
                          marginRight: "16px",
                        }}
                      >
                        {!isChecked && (
                          <Box
                            sx={{
                              position: "absolute",
                              width: isMobile ? "24px" : "34px",
                              height: isMobile ? "24px" : "34px",
                              backgroundColor: "#F97E44",
                              borderRadius: "50%",
                              zIndex: 1,
                            }}
                          />
                        )}
                        <Icon
                          component={
                            isChecked ? CheckCircleIcon : DepartmentIcon
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDepartmentCheckboxClick(dept);
                          }}
                          sx={{
                            fontSize: is1080x1920 ? "24px" : "18px",
                            color: isChecked ? "#1a73e8" : "white",
                            zIndex: 2,
                            position: "relative",
                            cursor: "pointer",
                          }}
                        />
                      </Box>
                      <ListItemText
                        primary={dept.department || "Unnamed Department"}
                        primaryTypographyProps={{
                          fontSize: is1080x1920 ? "24px" : "14px",
                          fontWeight: 500,
                          color: "#203D54",
                          fontFamily: "Montserrat, sans-serif",
                          fontStyle: "normal",
                          lineHeight: "normal",
                        }}
                      />
                      {dept.id === currentDepartment?.id ? (
                        <ExpandLessIcon
                          sx={{
                            color: "#5f6368",
                            fontSize: is1080x1920 ? "32px" : "20px",
                          }}
                        />
                      ) : (
                        <ChevronRightIcon
                          sx={{
                            color: "#5f6368",
                            fontSize: is1080x1920 ? "32px" : "20px",
                          }}
                        />
                      )}
                    </ListItem>

                    {dept.id === currentDepartment?.id && (
                      <Collapse in={true} timeout="auto" unmountOnExit>
                        <List
                          component="div"
                          disablePadding
                          sx={{
                            paddingLeft: is1080x1920 ? "32px" : "16px",
                          }}
                        >
                          {subLayerList.map((sublayer) => {
                            const isSubLayerChecked = visibleLayers.some(
                              (vl) => vl.id === sublayer.id
                            );
                            const subLayerIcon = getSubLayerIcon(sublayer);

                            return (
                              <ListItem
                                key={sublayer.id}
                                button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSubLayerCardClick(sublayer);
                                }}
                                sx={{
                                  padding: is1080x1920
                                    ? "8px 16px"
                                    : "4px 8px",
                                  borderRadius: "16px",
                                  "&:hover": { backgroundColor: "#f1f3f4" },
                                }}
                              >
                                <Box
                                  sx={{
                                    width: is1080x1920 ? "32px" : "24px",
                                    height: is1080x1920 ? "32px" : "24px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    marginRight: "8px",
                                  }}
                                >
                                  {subLayerIcon}
                                </Box>
                                <ListItemText
                                  primary={sublayer.layer}
                                  primaryTypographyProps={{
                                    fontSize: is1080x1920 ? "24px" : "14px",
                                    color: "#202124",
                                    fontFamily: "Montserrat, sans-serif",
                                  }}
                                />
                                {isSubLayerChecked && (
                                  <Box
                                    component="span"
                                    sx={{
                                      width: isMobile ? "18px" : "26px",
                                      height: isMobile ? "18px" : "26px",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      backgroundColor: "#1a73e8",
                                      borderRadius: "50%",
                                    }}
                                  >
                                    <CheckIcon
                                      sx={{
                                        color: "white",
                                        fontSize: is1080x1920 ? "20px" : "12px",
                                      }}
                                    />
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
