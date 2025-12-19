import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Button } from "@mui/material";
import LandingPage from "./components/LandingPage";
import MapContainer from "./components/Map/MapContainer";
import "./App.css";

function App() {
  const handleControlPanelClick = () => {
    window.location.href = "http://localhost:3001";
  };

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/map" element={<MapContainer />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Control Panel Button - Bottom Left */}
        <Button
          onClick={handleControlPanelClick}
          sx={{
            position: "fixed",
            bottom: { xs: "15px", md: "20px" },
            left: { xs: "15px", md: "20px" },
            padding: { xs: "8px 16px", md: "10px 20px" },
            minWidth: "auto",
            background: "linear-gradient(135deg, #0066cc 0%, #003d7a 100%)",
            fontFamily: "Montserrat, sans-serif",
            color: "white",
            fontWeight: 600,
            borderRadius: "25px",
            fontSize: { xs: "0.7rem", md: "0.8rem" },
            textTransform: "uppercase",
            letterSpacing: "1px",
            boxShadow: "0 3px 10px rgba(0, 102, 204, 0.3)",
            transition: "all 0.25s ease",
            zIndex: 1000,
            "&:hover": {
              transform: "translateY(-2px)",
              background: "linear-gradient(135deg, #0077ee 0%, #0052a3 100%)",
            },
          }}
        >
          Control Panel
        </Button>
      </div>
    </Router>
  );
}

export default App;
