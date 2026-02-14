"""
Clean AGANWADI data - remove duplicates and invalid coordinates
"""

import json
import os

# Bihar boundaries (approximate)
BIHAR_BOUNDS = {
    "min_lng": 83.0,
    "max_lng": 88.5,
    "min_lat": 24.0,
    "max_lat": 27.6
}

def is_valid_bihar_coordinate(lng, lat):
    """Check if coordinate is within Bihar boundaries"""
    return (BIHAR_BOUNDS["min_lng"] <= lng <= BIHAR_BOUNDS["max_lng"] and
            BIHAR_BOUNDS["min_lat"] <= lat <= BIHAR_BOUNDS["max_lat"])

def clean_data():
    input_file = "geodb.AGANWADI_Apr.json"
    output_file = "geodb.AGANWADI_Apr.json"  # Overwrite
    backup_file = "geodb.AGANWADI_Apr.backup.json"

    print("=" * 60)
    print("  AGANWADI Data Cleaner")
    print("=" * 60)

    # Load data
    print("\n[1/4] Loading data...")
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)

    print(f"     Total records: {len(data)}")

    # Backup original
    print("\n[2/4] Creating backup...")
    with open(backup_file, 'w', encoding='utf-8') as f:
        json.dump(data, f)
    print(f"     Backup saved to: {backup_file}")

    # Process data
    print("\n[3/4] Cleaning data...")
    seen_codes = set()
    cleaned_data = []
    stats = {
        "duplicates": 0,
        "invalid_coords": 0,
        "missing_geometry": 0,
        "valid": 0
    }

    for doc in data:
        # Check for geometry
        geom = doc.get('geometry')
        if not geom or not geom.get('coordinates'):
            stats["missing_geometry"] += 1
            continue

        coords = geom['coordinates']
        lng, lat = coords[0], coords[1]

        # Check coordinates are within Bihar
        if not is_valid_bihar_coordinate(lng, lat):
            stats["invalid_coords"] += 1
            continue

        # Check for duplicates by UniqueCode
        props = doc.get('properties', {})
        unique_code = props.get('UniqueCode')

        if unique_code and unique_code in seen_codes:
            stats["duplicates"] += 1
            continue

        if unique_code:
            seen_codes.add(unique_code)

        # Valid record
        cleaned_data.append(doc)
        stats["valid"] += 1

    print(f"     Duplicates removed: {stats['duplicates']}")
    print(f"     Invalid coordinates removed: {stats['invalid_coords']}")
    print(f"     Missing geometry removed: {stats['missing_geometry']}")
    print(f"     Valid records: {stats['valid']}")

    # Save cleaned data
    print("\n[4/4] Saving cleaned data...")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(cleaned_data, f, indent=2)

    print(f"     Saved to: {output_file}")

    print("\n" + "=" * 60)
    print(f"  SUCCESS! Cleaned {len(data)} -> {len(cleaned_data)} records")
    print(f"  Removed: {len(data) - len(cleaned_data)} records")
    print("=" * 60)

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    clean_data()
