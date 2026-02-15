/**
 * Shared popup utilities for formatting feature properties.
 * Used by both LayerManager (main map) and DistrictMiniMap (compare panel).
 */

/**
 * Escape HTML to prevent XSS in popup content
 */
export const escapeHtml = (str) => {
  if (str === null || str === undefined) return "N/A";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// ─── Fields to skip in popup display (KML metadata, internal IDs) ───
const SKIP_FIELDS = new Set([
  "geometry", "Tessellate", "Extrude", "Visibility", "Snippet",
  "tessellate", "extrude", "visibility", "snippet",
  "styleUrl", "styleurl", "StyleUrl", "altitudeMode",
  "FID",
]);

// ─── Friendly labels for common abbreviated field names ───
const LABEL_MAP = {
  RoadName: "Road Name",
  Old_NH_No: "Old NH No.",
  New_NH_No: "New NH No.",
  Proj_Statu: "Project Status",
  Start_From: "Start Point",
  End_Point: "End Point",
  Lane_Type: "Lane Type",
  NoOfCD: "CD Structures",
  Single_Lan: "Single Lane",
  DoubleLane: "Double Lane",
  Morethan7m: "Width > 7m",
  "2L_Length": "2-Lane Length",
  "4L_Length": "4-Lane Length",
  "6L_Length": "6-Lane Length",
  ROAD_TYPE: "Road Type",
  Intermedia: "Intermediate",
};

/** Check if a value is empty / meaningless */
const isEmptyValue = (val) => {
  if (val === null || val === undefined) return true;
  const s = String(val).trim();
  return s === "" || s === "--" || s === "-" || s === "N/A" || s === "null" || s === "undefined";
};

/** Check if a string looks like HTML */
const isHtml = (str) =>
  typeof str === "string" && str.length > 30 && /<[a-z][\s\S]*>/i.test(str);

/**
 * Parse an HTML description (from KML/KMZ source) and extract key-value pairs.
 */
const parseHtmlDescription = (html) => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    let rows = doc.querySelectorAll("table table tr");
    if (rows.length === 0) rows = doc.querySelectorAll("table tr");

    const result = {};
    rows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 2) {
        const key = cells[0].textContent.trim();
        const value = cells[1].textContent.trim();
        if (key) result[key] = value;
      }
    });
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
};

/**
 * Build a clean set of display fields from raw feature properties.
 * Parses HTML descriptions, skips KML metadata, filters empty values.
 */
export const buildDisplayFields = (properties) => {
  if (!properties) return {};

  const fields = {};
  const htmlFields = {};

  Object.entries(properties).forEach(([key, value]) => {
    if (key.startsWith("_") || SKIP_FIELDS.has(key)) return;
    const strVal = String(value);
    if (isHtml(strVal)) {
      const parsed = parseHtmlDescription(strVal);
      if (parsed) {
        Object.entries(parsed).forEach(([pk, pv]) => {
          if (!SKIP_FIELDS.has(pk)) htmlFields[pk] = pv;
        });
      }
    }
  });

  Object.entries(htmlFields).forEach(([k, v]) => {
    if (!isEmptyValue(v)) fields[k] = v;
  });

  Object.entries(properties).forEach(([key, value]) => {
    if (key.startsWith("_") || SKIP_FIELDS.has(key)) return;
    if (isHtml(String(value))) return;
    if (isEmptyValue(value)) return;
    if (!(key in fields)) fields[key] = String(value);
  });

  return fields;
};

/** Format a field key into a readable label */
export const formatLabel = (key) => {
  if (LABEL_MAP[key]) return LABEL_MAP[key];
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

/** Find a subtitle from the fields (road name, feature name, etc.) */
export const findSubtitle = (fields, rawProps) => {
  const candidates = ["RoadName", "road_name", "ROAD_NAME"];
  for (const k of candidates) {
    if (fields[k] && !isEmptyValue(fields[k])) return fields[k];
  }
  if (rawProps?.Name && !isEmptyValue(rawProps.Name)) return String(rawProps.Name);
  return null;
};

/**
 * Build the full popup HTML for a feature.
 * @param {string} layerName - Display name for the layer
 * @param {object} properties - Raw feature properties
 * @returns {string} HTML string
 */
export const buildPopupHtml = (layerName, properties) => {
  const fields = buildDisplayFields(properties);
  const subtitle = findSubtitle(fields, properties);
  const entries = Object.entries(fields);

  let bodyHtml;
  if (entries.length === 0) {
    bodyHtml = '<div class="lp-empty">No data available</div>';
  } else {
    bodyHtml = '<div class="lp-body">';
    entries.forEach(([key, value], idx) => {
      bodyHtml += `<div class="lp-row${idx % 2 === 0 ? " lp-row-alt" : ""}">
        <span class="lp-label">${escapeHtml(formatLabel(key))}</span>
        <span class="lp-value">${escapeHtml(value)}</span>
      </div>`;
    });
    bodyHtml += "</div>";
  }

  return `<div class="lp-container">
    <div class="lp-header">
      <div class="lp-header-title">${escapeHtml(layerName)}</div>
      ${subtitle ? `<div class="lp-header-subtitle">${escapeHtml(subtitle)}</div>` : ""}
    </div>
    ${bodyHtml}
  </div>`;
};
