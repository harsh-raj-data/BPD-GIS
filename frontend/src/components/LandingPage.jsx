import React from "react";
import {
  Button,
  Box,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import BPDLogo from "../assets/images/BPD_LOGO.jpg";

const LandingPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleButtonClick = () => {
    navigate(`map${location.search}`);
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        width: "100vw",
        backgroundColor: "#ffffff",
      }}
    >
      <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2.5rem",
          }}
        >
          {/* Logo */}
          <Box
            sx={{
              width: { xs: "180px", md: "250px" },
              height: { xs: "180px", md: "250px" },
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              "& img": {
                width: "100%",
                height: "100%",
                objectFit: "contain",
              },
            }}
          >
            <img src={BPDLogo} alt="BPD Logo" />
          </Box>

          {/* Explore Button */}
          <Button
            onClick={handleButtonClick}
            sx={{
              width: { xs: "220px", md: "280px" },
              height: { xs: "55px", md: "65px" },
              background: "linear-gradient(135deg, #0066cc 0%, #0052a3 50%, #003d7a 100%)",
              fontFamily: "Montserrat, sans-serif",
              color: "white",
              fontWeight: 700,
              borderRadius: "40px",
              fontSize: { xs: "1.1rem", md: "1.3rem" },
              textTransform: "uppercase",
              letterSpacing: "3px",
              boxShadow: "0 6px 18px rgba(0, 102, 204, 0.35), 0 3px 8px rgba(0, 0, 0, 0.12)",
              transition: "all 0.3s ease",
              "&:hover": {
                transform: "translateY(-3px)",
                background: "linear-gradient(135deg, #0052a3 0%, #0066cc 50%, #0080ff 100%)",
                boxShadow: "0 10px 25px rgba(0, 102, 204, 0.4), 0 6px 12px rgba(0, 0, 0, 0.15)",
              },
              "&:active": {
                transform: "translateY(-1px)",
                boxShadow: "0 6px 18px rgba(0, 102, 204, 0.35)",
              },
            }}
          >
            Explore GIS
          </Button>
        </Box>

    </Box>
  );
};

export default LandingPage;
