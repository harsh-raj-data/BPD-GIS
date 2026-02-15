import React, { useState, useEffect, useCallback } from "react";
import { IconButton, Box, Typography, Badge, Tooltip } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import HomeIcon from "@mui/icons-material/Home";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import RouteIcon from "@mui/icons-material/Route";
import DashboardIcon from "@mui/icons-material/Dashboard";
import logo_bipard from "../../assets/images/BPD_LOGO.jpg";
import HeaderFilterDropdown from "./HeaderFilterDropdown";
import "./Header.css";

const SIDEBAR_WIDTH = 320;

const Header = ({
  onMenuToggle,
  isMenuOpen,
  selections,
  boundaryOptions,
  boundaryLoading,
  onBoundarySelect,
  onBoundaryReset,
  compareMode,
  selectedDistricts,
  onEnableCompare,
  onDisableCompare,
  routeMode,
  onEnableRoutePlanner,
  onDisableRoutePlanner,
  onHome,
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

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

  return (
    <header
      className="header header-shadow"
      style={{
        flexShrink: 0,
        height: isMobile ? "44px" : "50px",
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        zIndex: 1001,
        width: "100%",
        borderBottom: "1px solid #edf0f5",
        transition: "padding-left 0.3s ease",
        paddingLeft: isMenuOpen && !isMobile ? `${SIDEBAR_WIDTH + 16}px` : "16px",
      }}
    >
      {/* Hamburger - only show when sidebar is closed */}
      {!isMenuOpen && (
        <IconButton
          aria-label="Open layer menu"
          size="small"
          onClick={onMenuToggle}
          sx={{
            p: "6px", mr: 1,
            borderRadius: "8px",
            color: "#1a1a2e",
            "&:hover": { backgroundColor: "#f0f4ff" },
          }}
        >
          <MenuIcon sx={{ fontSize: isMobile ? 22 : 24 }} />
        </IconButton>
      )}

      {/* Logo */}
      <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
        <img
          src={logo_bipard}
          alt="Bihar Sarkar"
          style={{ height: isMobile ? "30px" : "36px" }}
        />
      </Box>

      {/* Divider */}
      <Box sx={{
        width: "1px", height: 26, mx: 1.5,
        background: "#e2e8f0", flexShrink: 0,
      }} />

      {/* Title */}
      <Box sx={{ flex: 1, overflow: "hidden", mr: 1 }}>
        <Typography
          noWrap
          className="header-title"
          sx={{
            fontSize: isMobile ? "12px" : "14px",
            color: "#1a1a2e",
            textTransform: "uppercase",
            fontWeight: 700,
            letterSpacing: isMobile ? "0.5px" : "1.5px",
          }}
        >
          {isMobile ? "P&DD Bihar" : "Planning & Development Department, Bihar"}
        </Typography>
      </Box>

      {/* Home button */}
      <Tooltip title="Home - Reset map view">
        <IconButton
          size="small"
          onClick={onHome}
          sx={{
            mr: 0.5,
            borderRadius: "8px",
            color: "#1a1a2e",
            "&:hover": { backgroundColor: "#f0f4ff" },
          }}
        >
          <HomeIcon sx={{ fontSize: isMobile ? 20 : 22 }} />
        </IconButton>
      </Tooltip>

      {/* Route Planner button */}
      <Tooltip title={routeMode ? "Exit route planner" : "Route planner"}>
        <IconButton
          size="small"
          onClick={routeMode ? onDisableRoutePlanner : onEnableRoutePlanner}
          sx={{
            mr: 0.5,
            borderRadius: "8px",
            backgroundColor: routeMode ? "#1a73e8" : "transparent",
            color: routeMode ? "#fff" : "#1a1a2e",
            "&:hover": {
              backgroundColor: routeMode ? "#1557b0" : "#f0f4ff",
            },
          }}
        >
          <RouteIcon sx={{ fontSize: isMobile ? 20 : 22 }} />
        </IconButton>
      </Tooltip>

      {/* Compare button */}
      <Box sx={{
        opacity: routeMode ? 0.5 : 1,
        pointerEvents: routeMode ? "none" : "auto",
      }}>
        <Tooltip title={compareMode ? "Exit comparison" : "Compare districts"}>
          <IconButton
            size="small"
            onClick={compareMode ? onDisableCompare : onEnableCompare}
            sx={{
              mr: 1,
              borderRadius: "8px",
              backgroundColor: compareMode ? "#1a73e8" : "transparent",
              color: compareMode ? "#fff" : "#1a1a2e",
              "&:hover": {
                backgroundColor: compareMode ? "#1557b0" : "#f0f4ff",
              },
            }}
          >
            <Badge
              badgeContent={compareMode ? selectedDistricts?.length || 0 : 0}
              color="error"
              sx={{ "& .MuiBadge-badge": { fontSize: 10, minWidth: 16, height: 16 } }}
            >
              <CompareArrowsIcon sx={{ fontSize: isMobile ? 20 : 22 }} />
            </Badge>
          </IconButton>
        </Tooltip>
      </Box>

      {/* Filter */}
      <Box sx={{
        flexShrink: 0,
        opacity: (compareMode || routeMode) ? 0.5 : 1,
        pointerEvents: (compareMode || routeMode) ? "none" : "auto",
      }}>
        <HeaderFilterDropdown
          selections={selections}
          options={boundaryOptions}
          loading={boundaryLoading}
          onSelect={onBoundarySelect}
          onReset={onBoundaryReset}
        />
      </Box>

      {/* Control Panel */}
      <Tooltip title="Control Panel">
        <IconButton
          size="small"
          onClick={() => window.open("http://localhost:3001", "_blank")}
          sx={{
            ml: 0.5,
            borderRadius: "8px",
            color: "#1a1a2e",
            "&:hover": { backgroundColor: "#f0f4ff" },
          }}
        >
          <DashboardIcon sx={{ fontSize: isMobile ? 20 : 22 }} />
        </IconButton>
      </Tooltip>
    </header>
  );
};

export default Header;
