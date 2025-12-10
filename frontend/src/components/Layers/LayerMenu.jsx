/**
 * LayerMenu Component
 * Sidebar menu for managing department layers and sub-layers
 */

import React, { useState } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemText,
  Collapse,
  Checkbox,
  IconButton,
  Typography,
  Box,
  Divider,
} from "@mui/material";
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import "./LayerMenu.css";

const LayerMenu = ({ departments, visibleLayers, onLayerToggle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedDepts, setExpandedDepts] = useState(new Set());
  const [expandedLayers, setExpandedLayers] = useState(new Set());

  const toggleDrawer = () => setIsOpen(!isOpen);

  const toggleDepartment = (deptId) => {
    setExpandedDepts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(deptId)) {
        newSet.delete(deptId);
      } else {
        newSet.add(deptId);
      }
      return newSet;
    });
  };

  const toggleLayer = (layerId) => {
    setExpandedLayers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(layerId)) {
        newSet.delete(layerId);
      } else {
        newSet.add(layerId);
      }
      return newSet;
    });
  };

  const isLayerVisible = (layerId) => {
    return visibleLayers.some((layer) => layer.id === layerId);
  };

  const handleSubLayerToggle = (subLayer) => {
    const isVisible = isLayerVisible(subLayer.id);
    onLayerToggle(subLayer, !isVisible);
  };

  return (
    <>
      {/* Menu Toggle Button */}
      <IconButton
        className="layer-menu-toggle"
        onClick={toggleDrawer}
        sx={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 1200,
          backgroundColor: "white",
          boxShadow: 2,
          "&:hover": { backgroundColor: "#f5f5f5" },
        }}
      >
        <MenuIcon />
      </IconButton>

      {/* Drawer Menu */}
      <Drawer
        anchor="left"
        open={isOpen}
        onClose={toggleDrawer}
        PaperProps={{
          sx: {
            width: 350,
            maxWidth: "90vw",
          },
        }}
      >
        <Box className="layer-menu-header">
          <Typography variant="h6">BIPARD GIS</Typography>
          <IconButton onClick={toggleDrawer}>
            <CloseIcon />
          </IconButton>
        </Box>

        <Divider />

        <List className="layer-menu-list">
          {departments.map((dept) => (
            <div key={dept.id}>
              {/* Department */}
              <ListItem
                button
                onClick={() => toggleDepartment(dept.id)}
                className="department-item"
              >
                <ListItemText
                  primary={dept.department}
                  primaryTypographyProps={{
                    fontWeight: "bold",
                    fontSize: "0.95rem",
                  }}
                />
                {expandedDepts.has(dept.id) ? (
                  <ExpandLessIcon />
                ) : (
                  <ExpandMoreIcon />
                )}
              </ListItem>

              {/* Department Layers */}
              <Collapse in={expandedDepts.has(dept.id)} timeout="auto">
                <List component="div" disablePadding>
                  {dept.layers?.map((layer) => (
                    <div key={layer.id}>
                      {/* Layer */}
                      <ListItem
                        button
                        onClick={() => toggleLayer(layer.id)}
                        sx={{ pl: 4 }}
                        className="layer-item"
                      >
                        <ListItemText
                          primary={layer.layer}
                          primaryTypographyProps={{
                            fontSize: "0.9rem",
                          }}
                        />
                        {layer.subLayers?.length > 0 &&
                          (expandedLayers.has(layer.id) ? (
                            <ExpandLessIcon fontSize="small" />
                          ) : (
                            <ExpandMoreIcon fontSize="small" />
                          ))}
                      </ListItem>

                      {/* Sub-layers */}
                      <Collapse
                        in={expandedLayers.has(layer.id)}
                        timeout="auto"
                      >
                        <List component="div" disablePadding>
                          {layer.subLayers?.map((subLayer) => (
                            <ListItem
                              key={subLayer.id}
                              sx={{ pl: 6 }}
                              className="sublayer-item"
                            >
                              <Checkbox
                                edge="start"
                                checked={isLayerVisible(subLayer.id)}
                                onChange={() => handleSubLayerToggle(subLayer)}
                                size="small"
                              />
                              <ListItemText
                                primary={subLayer.layer}
                                primaryTypographyProps={{
                                  fontSize: "0.85rem",
                                }}
                              />
                            </ListItem>
                          ))}
                        </List>
                      </Collapse>
                    </div>
                  ))}
                </List>
              </Collapse>
            </div>
          ))}
        </List>

        {/* Footer */}
        <Box className="layer-menu-footer">
          <Typography variant="caption" color="textSecondary">
            {visibleLayers.length} layer(s) visible
          </Typography>
        </Box>
      </Drawer>
    </>
  );
};

export default LayerMenu;
