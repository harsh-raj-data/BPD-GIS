import React, { useEffect, useState } from "react";
import {
  Button,
  Typography,
  Box,
  useMediaQuery,
  CircularProgress,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import BIPARDLogo from "../assets/images/BIPARD_logo.png";
import { API_BASE_URL } from "../constants/config";

const useStyles = makeStyles((theme) => ({
  kioskContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-evenly",
    height: "100vh",
    padding: "2rem 1rem",
    boxSizing: "border-box",
    overflow: "hidden",
  },
  logo: ({ isSmallScreen }) => ({
    width: isSmallScreen ? "120px" : "180px",
    height: isSmallScreen ? "120px" : "180px",
    marginBottom: "1.5rem",
    position: "relative",
    maxWidth: "25vw",
    maxHeight: "25vw",
  }),
  logoInner: {
    position: "absolute",
    top: "25%",
    left: "25%",
    width: "50%",
    height: "50%",
    backgroundSize: "200%",
    backgroundPosition: "center",
    borderRadius: "50%",
  },
  title: {
    color: "#ffffff",
    fontSize: "1.8rem",
    fontWeight: 700,
    textAlign: "center",
    marginBottom: "0.2rem",
  },
  landingImage: ({ isSmallScreen }) => ({
    width: isSmallScreen ? "200px" : "300px",
    height: "auto",
    display: "block",
    maxWidth: "90%",
  }),
  button: ({ isSmallScreen }) => ({
    width: isSmallScreen ? "50%" : "15%",
    height: "50px",
    backgroundColor: "#203D54 !important",
    fontFamily: "Montserrat, sans-serif !important",
    border: "1px white solid !important",
    color: "white !important",
    fontWeight: "600 !important",
    borderRadius: "15px !important",
    fontSize: "1.2rem",
    textTransform: "none !important",
    boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.1)",
  }),
  gis: ({ isSmallScreen }) => ({
    fontWeight: 900,
    width: isSmallScreen ? "auto" : "100%",
    textAlign: "center",
    fontFamily: "Inter !important",
    fontSize: isSmallScreen ? "20px !important" : "39.037px !important",
    fontStyle: "normal",
    fontWeight: "700",
  }),
}));

const LandingPage = () => {
  const location = useLocation();
  const isSmallScreen = useMediaQuery("(max-width:600px)");
  const classes = useStyles({ isSmallScreen });
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const innerLogoRef = React.useRef(null);

  useEffect(() => {
    console.log("Landing page - fetching departments");
    const fetchDepartments = async () => {
      try {
        const response = await axios.post(`${API_BASE_URL}/api/mongo/generic`, {
          collection_name: "departments",
          filters: [],
          limit: 50,
          offset: 0,
        });
        setDepartments(response.data);
      } catch (err) {
        console.error("Failed to fetch departments:", err);
        setError("Failed to fetch departments");
      } finally {
        setLoading(false);
      }
    };
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (!innerLogoRef.current) return;

    const keyframes = [
      { transform: "rotate(0deg)" },
      { transform: "rotate(360deg)" },
    ];

    const options = {
      duration: 6000,
      iterations: Infinity,
      easing: "linear",
    };

    const animation = innerLogoRef.current.animate(keyframes, options);

    return () => {
      animation.cancel();
    };
  }, [isSmallScreen]);

  const handleButtonClick = () => {
    navigate(`map${location.search}`, { state: { departments } });
  };

  return (
    <Box className={classes.kioskContainer}>
      <div className={classes.logo}>
        <img
          src={BIPARDLogo}
          alt="BIPARD Logo"
          style={{ width: "100%", height: "100%" }}
        />
        <div
          ref={innerLogoRef}
          style={{
            position: "absolute",
            top: "15%",
            left: "15%",
            width: "70%",
            height: "70%",
            backgroundImage: `url(${BIPARDLogo})`,
            backgroundSize: "143%",
            backgroundPosition: "center",
            borderRadius: "50%",
          }}
        />
      </div>
      {loading ? (
        <CircularProgress />
      ) : error ? (
        <Typography color="error">{error}</Typography>
      ) : (
        <Button className={classes.button} onClick={handleButtonClick}>
          Explore
        </Button>
      )}
    </Box>
  );
};

export default LandingPage;
