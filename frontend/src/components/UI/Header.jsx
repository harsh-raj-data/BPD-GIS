import React, { useState, useEffect } from "react";
import MenuIcon from "@mui/icons-material/Menu";
import logo_bipard from "../../assets/images/BPD_LOGO.jpg";
import HeaderFilterDropdown from "./HeaderFilterDropdown";
import "./Header.css";

const Header = ({
  onMenuToggle,
  selections,
  boundaryOptions,
  boundaryLoading,
  onBoundarySelect,
  onBoundaryReset,
}) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [is1080x1920, setIs1080x1920] = useState(
    window.innerWidth === 1080 && window.innerHeight === 1920
  );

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

  return (
    <header
      className="header header-shadow"
      style={{
        flexShrink: 0,
        height: isMobile ? "30px" : "35px",
        background: "white",
        display: "flex",
        alignItems: "center",
        padding: is1080x1920 ? "20px 16px" : "10px 4px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        zIndex: 1001,
        width: "100%",
      }}
    >
      {!is1080x1920 && (
        <MenuIcon
          sx={{
            width: "30px",
            height: "30px",
            cursor: "pointer",
            verticalAlign: "middle",
          }}
          onClick={onMenuToggle}
        />
      )}
      {/* Left - Logo */}
      <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
        <img
          src={logo_bipard}
          alt="Logo"
          style={{
            height: "30px",
            marginLeft: "5px",
          }}
        />
      </div>
      {/* Center - Title */}
      <div
        style={{
          flex: 1,
          textAlign: "center",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          margin: "0 5px",
        }}
      >
        <h1
          className="header-title"
          style={{
            fontSize: is1080x1920
              ? "27px"
              : window.innerWidth > 600
              ? "19px"
              : "17px",
            color: "black",
            margin: 0,
          }}
        >
          {isMobile
            ? "P&DD BIHAR"
            : "PLANNING & DEVELOPMENT DEPARTMENT, BIHAR"}
        </h1>
      </div>

      {/* Right - Filter Dropdown */}
      <div style={{ flexShrink: 0, marginRight: "8px" }}>
        <HeaderFilterDropdown
          selections={selections}
          options={boundaryOptions}
          loading={boundaryLoading}
          onSelect={onBoundarySelect}
          onReset={onBoundaryReset}
        />
      </div>
    </header>
  );
};

export default Header;
