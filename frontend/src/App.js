import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./components/LandingPage";
import MapContainer from "./components/Map/MapContainer";
import "./App.css";

// Error Boundary to prevent blank-screen crashes
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary]", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: "100vh", fontFamily: "Montserrat, sans-serif",
          backgroundColor: "#f5f5f5", padding: "20px", textAlign: "center",
        }}>
          <h2 style={{ color: "#333", marginBottom: "16px" }}>Something went wrong</h2>
          <p style={{ color: "#666", marginBottom: "24px" }}>
            The application encountered an unexpected error.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 24px", background: "#0066cc", color: "white",
              border: "none", borderRadius: "8px", cursor: "pointer",
              fontFamily: "Montserrat, sans-serif", fontSize: "14px",
            }}
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/map" element={<MapContainer />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
