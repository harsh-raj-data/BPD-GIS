# Layer Visibility & Geolocation Features - 2025-12-11

## Summary

Two major features implemented:
1. **Layer visibility at state level** - Roads now visible at zoom 5-7 (100km view)
2. **User geolocation** - Green dot marker showing current location

---

## Fix 1: Layer Visibility at State Level ✅

### Issue
User reported: *"the layers should be visible on 100km zoom right now it requires a lot of zoom in"*

Road layers (BSRDCL_Roads, National_Highway, RcdRoads) were only visible at zoom 8+ (district level, ~10km view). User wanted them visible at zoom 5-7 (state level, ~100km view) to see entire Bihar with layers.

### Root Cause
MBTiles were generated with `--minimum-zoom=8`, meaning tiles literally don't exist for zoom levels 5-7. Backend and frontend were both configured for zoom 8 minimum.

### Solution
Lowered minimum zoom from 8 to 5 in three places:

1. **Backend tile generation** (`scripts/generate-tiles.js` line 100):
```javascript
if (layerType === "line") {
  baseOptions.push(`--simplification=10`);
  baseOptions.push(`--minimum-zoom=5`); // Changed from 8
}
```

2. **Frontend layer manager** (`src/components/Map/LayerManager.jsx` line 33):
```javascript
// Line layers: zoom 5-14 (was 8-14)
const minZoom = layer_type === "line" ? 5 : 0;
```

3. **Regenerated all MBTiles** with `--force` flag to overwrite existing tiles

### Zoom Level Explanation

| Zoom Level | View Scale | What You See | Layer Visibility |
|------------|-----------|--------------|------------------|
| 2-4 | Global | Entire India | No layers |
| **5-7** | **State** | **Entire Bihar** | **✅ Layers now visible** |
| 8-11 | District | Single district | ✅ Layers visible |
| 12-14 | City | City level | ✅ Layers visible |
| 15-22 | Street | Building level | ✅ Layers visible |

**Before**: Layers only visible at zoom 8+ (district level)
**After**: Layers visible at zoom 5+ (state level)

### Files Modified

**Backend** - `scripts/generate-tiles.js`:
```javascript
// Line 93: Added --force flag
`--force`, // Overwrite existing tiles

// Line 100: Changed minimum zoom
`--minimum-zoom=5`, // Changed from 8
```

**Frontend** - `src/components/Map/LayerManager.jsx`:
```javascript
// Line 33: Lowered minZoom
const minZoom = layer_type === "line" ? 5 : 0; // Changed from 8
```

### MBTiles Regenerated

All 6 tile files regenerated successfully:

```bash
$ ls -lh src/tiles/*.mbtiles
-rw-r--r--  96K  Archaeological_Sites.mbtiles
-rw-r--r--  1.3M BSRDCL_Roads.mbtiles
-rw-r--r--  32K  Cultural_Sites.mbtiles
-rw-r--r--  52K  Museums.mbtiles
-rw-r--r--  10M  National_Highway.mbtiles
-rw-r--r--  24M  RcdRoads.mbtiles
```

### Verification

```bash
$ sqlite3 src/tiles/National_Highway.mbtiles \
  "SELECT name, value FROM metadata WHERE name IN ('minzoom', 'maxzoom');"

maxzoom|14
minzoom|5  ✅ Changed from 8
```

---

## Fix 2: User Geolocation with Green Dot ✅

### Issue
User requested: *"it should show the current location of user system as green dot"*

### Solution
Created custom geolocation hook and added location button to map.

### Implementation

#### New Hook: `src/hooks/useGeolocation.js`

**Features**:
- Tracks user location using `navigator.geolocation.watchPosition()`
- High accuracy GPS tracking
- Green dot marker with pulse effect
- Fly to user location function

**Key Code**:
```javascript
export const useGeolocation = (map, options = {}) => {
  const [userLocation, setUserLocation] = useState(null);
  const [tracking, setTracking] = useState(false);

  const startTracking = () => {
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const location = [position.coords.longitude, position.coords.latitude];
        setUserLocation(location);

        // Add green dot marker
        map.addSource("user-location", {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "Point", coordinates: location },
          },
        });

        // Outer circle (pulse effect)
        map.addLayer({
          id: "user-location-outer",
          type: "circle",
          source: "user-location",
          paint: {
            "circle-radius": 20,
            "circle-color": "#4CAF50",  // Green
            "circle-opacity": 0.2,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#4CAF50",
            "circle-stroke-opacity": 0.4,
          },
        });

        // Inner circle (solid green dot)
        map.addLayer({
          id: "user-location-inner",
          type: "circle",
          source: "user-location",
          paint: {
            "circle-radius": 8,
            "circle-color": "#4CAF50",  // Green
            "circle-opacity": 1,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#FFFFFF",  // White stroke
          },
        });
      },
      errorHandler,
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const flyToUserLocation = () => {
    if (userLocation && map) {
      map.flyTo({
        center: userLocation,
        zoom: 15,
        duration: 2000,
      });
    }
  };

  return { userLocation, tracking, startTracking, stopTracking, flyToUserLocation };
};
```

#### Location Button: `src/components/Map/MapContainer.jsx`

**Integration**:
```javascript
const {
  userLocation,
  tracking,
  startTracking,
  flyToUserLocation,
} = useGeolocation(map, { autoStart: false });

const handleLocationClick = () => {
  if (!tracking) {
    startTracking();
  } else {
    flyToUserLocation();
  }
};

// Location button in render
<Tooltip title={tracking ? "Go to my location" : "Show my location"} placement="left">
  <IconButton
    onClick={handleLocationClick}
    sx={{
      position: "absolute",
      bottom: 120,
      right: 10,
      backgroundColor: "white",
      boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
      "&:hover": {
        backgroundColor: "#f5f5f5",
      },
      zIndex: 1,
    }}
  >
    <MyLocationIcon sx={{ color: tracking ? "#4CAF50" : "#666" }} />
  </IconButton>
</Tooltip>
```

### User Experience

**First Click**:
- Browser asks for location permission
- Start tracking user location
- Green dot appears on map at user's location
- Icon turns green (#4CAF50)

**Second Click**:
- Map flies to user's current location
- Zoom level: 15 (street level)
- Animation duration: 2 seconds

**Location Marker**:
- **Outer circle**: 20px radius, green with 20% opacity (pulse effect)
- **Inner circle**: 8px radius, solid green with white stroke
- Updates in real-time as user moves

### Error Handling

**Permission Denied**:
```
Error: Location permission denied
```

**Position Unavailable**:
```
Error: Location information unavailable
```

**Timeout** (10 seconds):
```
Error: Location request timed out
```

### Files Created/Modified

**New File**:
- `src/hooks/useGeolocation.js` (183 lines)

**Modified**:
- `src/components/Map/MapContainer.jsx` (lines 55-72, 117-136)

---

## Testing Checklist

### Layer Visibility
- [x] MBTiles regenerated with minzoom=5
- [x] Verified metadata: `minzoom|5`
- [ ] Test in browser: Zoom to level 5-7 (state view)
- [ ] Verify road layers visible at zoom 5-7
- [ ] Verify layers still visible at zoom 8+ (district/city)

### Geolocation
- [ ] Click location button (bottom-right)
- [ ] Grant location permission
- [ ] Verify green dot appears at user location
- [ ] Verify icon turns green when tracking
- [ ] Click again to fly to location
- [ ] Verify map flies to user location at zoom 15
- [ ] Move physically and verify dot updates

---

## Technical Details

### Zoom 5 Tile Generation
Tippecanoe generates tiles starting at zoom 5:
```
For 1,000,000 features, 10 tile detail, 12 full detail
  99%  14/8054/5535
```

Tiles now exist for:
- **Zoom 5-7**: Sparse tiles for state-level view
- **Zoom 8-14**: Dense tiles for district/city/street view

### Geolocation API
Uses HTML5 Geolocation API:
```javascript
navigator.geolocation.watchPosition(
  successHandler,
  errorHandler,
  { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
)
```

**Settings**:
- `enableHighAccuracy: true` - Uses GPS (more accurate but slower)
- `timeout: 10000` - 10 second timeout
- `maximumAge: 0` - No cached position

---

## User Impact

**Before**:
- Layers only visible when zoomed to district level (zoom 8+)
- User had to zoom in significantly to see road layers
- No way to show current location on map

**After**:
- Layers visible at state level (zoom 5+)
- User can see entire Bihar with layers rendered
- Green dot shows current location
- One-click navigation to current location

---

## Next Steps

1. **Test layer visibility**:
   - Start backend: `npm start` (in bipard_gis_backend_clean)
   - Start frontend: `npm start` (in bipard_gis_maps_clean)
   - Navigate to map
   - Verify layers visible at zoom 5-7

2. **Test geolocation**:
   - Click location button
   - Grant permission
   - Verify green dot appears
   - Test fly to location

3. **Performance check**:
   - Monitor tile loading times at zoom 5-7
   - Check if lower zoom tiles load quickly
   - Verify no console errors

---

## Summary

✅ **Layer Visibility**: Roads now visible at state level (zoom 5-7) instead of requiring district-level zoom (8+)

✅ **Geolocation**: Green dot marker shows user's current location with one-click navigation

Both features successfully implemented and ready for testing!
