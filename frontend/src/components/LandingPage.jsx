import React from "react";
import { Button, Box, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DashboardIcon from "@mui/icons-material/Dashboard";
import BPDLogo from "../assets/images/BPD_LOGO.jpg";

const keyframes = `
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(30px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes blob1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(40px, -30px) scale(1.05); }
  50% { transform: translate(-20px, 20px) scale(0.95); }
  75% { transform: translate(20px, 40px) scale(1.02); }
}
@keyframes blob2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(-50px, 30px) scale(1.08); }
  66% { transform: translate(30px, -40px) scale(0.96); }
}
@keyframes slideRight {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}
@keyframes arrowBounce {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(4px); }
}
@keyframes spinCW {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
@keyframes spinCCW {
  from { transform: rotate(360deg); }
  to   { transform: rotate(0deg); }
}
@keyframes dashDraw {
  to { stroke-dashoffset: 0; }
}
@keyframes floatNode {
  0%, 100% { opacity: 0.15; transform: translate(0, 0); }
  50% { opacity: 0.4; transform: translate(var(--dx, 10px), var(--dy, -10px)); }
}
@keyframes linePulse {
  0%, 100% { opacity: 0.03; }
  50% { opacity: 0.08; }
}
`;

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <>
      <style>{keyframes}</style>
      <Box sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        background: "#ffffff",
      }}>

        {/* ---- Animated gradient blobs ---- */}
        <Box sx={{
          position: "absolute",
          top: "-20%", right: "-10%",
          width: { xs: 350, md: 600 },
          height: { xs: 350, md: 600 },
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,102,204,0.07) 0%, rgba(0,150,255,0.03) 40%, transparent 70%)",
          filter: "blur(40px)",
          animation: "blob1 18s ease-in-out infinite",
          pointerEvents: "none",
        }} />
        <Box sx={{
          position: "absolute",
          bottom: "-15%", left: "-5%",
          width: { xs: 300, md: 500 },
          height: { xs: 300, md: 500 },
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,80,180,0.06) 0%, rgba(0,120,255,0.02) 40%, transparent 70%)",
          filter: "blur(40px)",
          animation: "blob2 22s ease-in-out infinite",
          pointerEvents: "none",
        }} />
        <Box sx={{
          position: "absolute",
          top: "50%", left: "30%",
          width: { xs: 200, md: 350 },
          height: { xs: 200, md: 350 },
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,180,255,0.04) 0%, transparent 60%)",
          filter: "blur(30px)",
          animation: "blob1 15s ease-in-out 3s infinite",
          pointerEvents: "none",
        }} />

        {/* ---- Dot grid pattern ---- */}
        <Box sx={{
          position: "absolute", inset: 0,
          opacity: 0.4,
          backgroundImage: "radial-gradient(rgba(0,60,120,0.07) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          pointerEvents: "none",
        }} />

        {/* ---- Animated connecting lines (network/map feel) ---- */}
        <svg
          style={{
            position: "absolute", inset: 0, width: "100%", height: "100%",
            pointerEvents: "none", overflow: "hidden",
          }}
        >
          {/* Diagonal lines */}
          <line x1="10%" y1="0%" x2="40%" y2="100%" stroke="rgba(0,102,204,0.04)" strokeWidth="1"
            style={{ animation: "linePulse 6s ease-in-out infinite" }} />
          <line x1="60%" y1="0%" x2="90%" y2="100%" stroke="rgba(0,102,204,0.03)" strokeWidth="1"
            style={{ animation: "linePulse 8s ease-in-out 2s infinite" }} />
          <line x1="80%" y1="0%" x2="20%" y2="100%" stroke="rgba(0,102,204,0.04)" strokeWidth="1"
            style={{ animation: "linePulse 7s ease-in-out 1s infinite" }} />
          <line x1="95%" y1="10%" x2="5%" y2="90%" stroke="rgba(0,102,204,0.03)" strokeWidth="1"
            style={{ animation: "linePulse 9s ease-in-out 3s infinite" }} />

          {/* Animated dashed circle - top right */}
          <circle cx="85%" cy="15%" r="80" fill="none" stroke="rgba(0,102,204,0.05)" strokeWidth="1"
            strokeDasharray="8 12"
            style={{ animation: "spinCW 30s linear infinite", transformOrigin: "85% 15%" }} />

          {/* Animated dashed circle - bottom left */}
          <circle cx="12%" cy="80%" r="60" fill="none" stroke="rgba(26,26,46,0.04)" strokeWidth="1"
            strokeDasharray="6 10"
            style={{ animation: "spinCCW 25s linear infinite", transformOrigin: "12% 80%" }} />
        </svg>

        {/* ---- Floating nodes ---- */}
        {[
          { top: "12%", left: "18%", dx: "15px", dy: "-12px", dur: "7s", del: "0s", size: 5 },
          { top: "22%", left: "78%", dx: "-20px", dy: "10px", dur: "9s", del: "1s", size: 4 },
          { top: "65%", left: "12%", dx: "12px", dy: "18px", dur: "8s", del: "2s", size: 6 },
          { top: "75%", left: "85%", dx: "-15px", dy: "-15px", dur: "10s", del: "0.5s", size: 4 },
          { top: "45%", left: "8%",  dx: "20px", dy: "-8px", dur: "11s", del: "3s", size: 5 },
          { top: "35%", left: "92%", dx: "-10px", dy: "20px", dur: "8s", del: "1.5s", size: 3 },
          { top: "88%", left: "55%", dx: "8px", dy: "-20px", dur: "9s", del: "2.5s", size: 5 },
          { top: "8%",  left: "50%", dx: "-12px", dy: "15px", dur: "7s", del: "4s", size: 4 },
        ].map((n, i) => (
          <Box key={i} sx={{
            position: "absolute",
            top: n.top, left: n.left,
            width: n.size, height: n.size,
            borderRadius: "50%",
            background: "rgba(0,102,204,0.25)",
            "--dx": n.dx, "--dy": n.dy,
            animation: `floatNode ${n.dur} ease-in-out ${n.del} infinite`,
            pointerEvents: "none",
          }} />
        ))}

        {/* ===== Content ===== */}
        <Box sx={{
          position: "relative", zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          maxWidth: 700,
          px: 3,
        }}>

          {/* Logo with border */}
          <Box sx={{
            width: { xs: 110, sm: 130, md: 150 },
            height: { xs: 110, sm: 130, md: 150 },
            mb: { xs: 3, md: 4 },
            p: 1.5,
            border: "2px solid rgba(0,102,204,0.15)",
            borderRadius: "12px",
            animation: "fadeInUp 0.9s ease-out both",
            "& img": {
              width: "100%",
              height: "100%",
              objectFit: "contain",
            },
          }}>
            <img src={BPDLogo} alt="Bihar Sarkar" />
          </Box>

          {/* Govt label */}
          <Typography sx={{
            color: "#0066cc",
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 600,
            fontSize: { xs: "0.55rem", sm: "0.65rem", md: "0.72rem" },
            letterSpacing: "5px",
            textTransform: "uppercase",
            mb: { xs: 1.5, md: 2 },
            animation: "fadeInUp 0.9s ease-out 0.1s both",
          }}>
            Government of Bihar
          </Typography>

          {/* Main title */}
          <Box sx={{ textAlign: "center", animation: "fadeInUp 0.9s ease-out 0.2s both" }}>
            <Typography sx={{
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 300,
              fontSize: { xs: "2rem", sm: "2.8rem", md: "3.8rem" },
              lineHeight: 1.1,
              color: "#1a1a2e",
              letterSpacing: "-1px",
            }}>
              Planning &
            </Typography>
            <Typography sx={{
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 800,
              fontSize: { xs: "2rem", sm: "2.8rem", md: "3.8rem" },
              lineHeight: 1.1,
              color: "#1a1a2e",
              letterSpacing: "-1px",
            }}>
              Development
            </Typography>
            <Typography sx={{
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 300,
              fontSize: { xs: "2rem", sm: "2.8rem", md: "3.8rem" },
              lineHeight: 1.1,
              color: "#1a1a2e",
              letterSpacing: "-1px",
            }}>
              Department
            </Typography>
          </Box>

          {/* Accent line */}
          <Box sx={{
            mt: { xs: 2, md: 3 },
            mb: { xs: 1.5, md: 2 },
            width: { xs: 40, md: 60 },
            height: "3px",
            background: "#0066cc",
            borderRadius: "2px",
            transformOrigin: "left",
            animation: "fadeIn 0.6s ease-out 0.4s both, slideRight 0.6s ease-out 0.4s both",
          }} />

          {/* Subtitle */}
          <Typography sx={{
            color: "#8892a4",
            fontFamily: "'Montserrat', sans-serif",
            fontWeight: 500,
            fontSize: { xs: "0.65rem", sm: "0.75rem", md: "0.82rem" },
            letterSpacing: { xs: "3px", md: "6px" },
            textTransform: "uppercase",
            textAlign: "center",
            mb: { xs: 3, md: 4 },
            animation: "fadeInUp 0.9s ease-out 0.45s both",
          }}>
            Geographic Information System
          </Typography>

          {/* CTA Buttons */}
          <Box sx={{
            display: "flex",
            gap: { xs: 1.5, md: 2 },
            flexWrap: "wrap",
            justifyContent: "center",
            animation: "fadeInUp 0.9s ease-out 0.6s both",
          }}>
            <Button
              onClick={() => navigate("/map")}
              endIcon={
                <ArrowForwardIcon sx={{
                  fontSize: "1.1rem !important",
                  animation: "arrowBounce 1.5s ease-in-out infinite",
                }} />
              }
              sx={{
                px: { xs: 4, md: 5 },
                py: { xs: 1.3, md: 1.5 },
                background: "#1a1a2e",
                color: "#fff",
                fontFamily: "'Montserrat', sans-serif",
                fontWeight: 600,
                fontSize: { xs: "0.8rem", md: "0.88rem" },
                letterSpacing: "2px",
                textTransform: "uppercase",
                borderRadius: "6px",
                boxShadow: "0 2px 20px rgba(26,26,46,0.15)",
                transition: "all 0.3s ease",
                "&:hover": {
                  background: "#0066cc",
                  transform: "translateY(-2px)",
                  boxShadow: "0 8px 30px rgba(0,102,204,0.25)",
                },
                "&:active": {
                  transform: "translateY(0)",
                },
              }}
            >
              Explore GIS
            </Button>

            <Button
              onClick={() => window.open("http://localhost:3001", "_blank")}
              startIcon={<DashboardIcon sx={{ fontSize: "1.1rem !important" }} />}
              sx={{
                px: { xs: 3, md: 4 },
                py: { xs: 1.3, md: 1.5 },
                background: "transparent",
                color: "#1a1a2e",
                fontFamily: "'Montserrat', sans-serif",
                fontWeight: 600,
                fontSize: { xs: "0.8rem", md: "0.88rem" },
                letterSpacing: "2px",
                textTransform: "uppercase",
                borderRadius: "6px",
                border: "2px solid #1a1a2e",
                transition: "all 0.3s ease",
                "&:hover": {
                  background: "#1a1a2e",
                  color: "#fff",
                  transform: "translateY(-2px)",
                  boxShadow: "0 8px 30px rgba(26,26,46,0.2)",
                },
                "&:active": {
                  transform: "translateY(0)",
                },
              }}
            >
              Control Panel
            </Button>
          </Box>
        </Box>

        {/* Bottom accent */}
        <Box sx={{
          position: "absolute",
          bottom: 0, left: 0, right: 0,
          height: "3px",
          background: "linear-gradient(90deg, #0066cc, #00aaff, #0066cc)",
          animation: "fadeIn 1s ease-out 1s both",
        }} />
      </Box>
    </>
  );
};

export default LandingPage;
