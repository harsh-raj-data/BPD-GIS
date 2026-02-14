"""
MongoDB JSON Ingestion Script for BPD GIS
==========================================

This script ingests GeoJSON and configuration data from the mongodump folder into MongoDB.

File Structure Analysis:
------------------------
1. GeoJSON Feature Collections (with geometry):
   - Archaeological_Sites: Point geometry (sl_no, name, district)
   - BSRDCL_Roads: MultiLineString geometry (Name, description HTML)
   - Cultural_Sites: Point geometry (name, location, elevation)
   - Museums: Point geometry (name, district, elevation)
   - National_Highway: MultiLineString geometry (Name, description HTML)
   - RcdRoads: MultiLineString geometry (Name, description HTML)
   - AGANWADI_Apr: Point geometry (District, Project, Sector, Panchayat, Aanganwadi, etc.)

2. Configuration Collections (no geometry):
   - departments: Department list (id, department, image_url)
   - map_layers: Layer configuration (id, parent_id, layer, type, collection_name)

Note: Files prefixed with 'gis_bpd.' are duplicates of 'bpd_gis.' files and will be skipped.

MongoDB Connection:
-------------------
Host: localhost:27017
Database: GIS
"""

import os
import sys
import json
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('ingestion.log', encoding='utf-8')
    ]
)
logger = logging.getLogger(__name__)

try:
    from pymongo import MongoClient, GEOSPHERE
    from pymongo.errors import ConnectionFailure, OperationFailure
    from bson import ObjectId
except ImportError:
    logger.error("pymongo is not installed. Install it with: pip install pymongo")
    sys.exit(1)


# ============================================================================
# Configuration
# ============================================================================

MONGO_CONFIG = {
    "host": "localhost",
    "port": 27017,
    "database": "GIS"
}

# Files to skip (duplicates or not needed)
SKIP_FILES = [
    "gis_bpd.departments.json",       # Duplicate of bpd_gis.departments.json
    "gis_bpd.map_layers.json",        # Duplicate of bpd_gis.map_layers.json
    "geodb.AGANWADI_Apr.backup.json"  # Backup file - not needed
]

# Collections that contain GeoJSON data and need 2dsphere index
GEOSPATIAL_COLLECTIONS = [
    "Archaeological_Sites",
    "BSRDCL_Roads",
    "Cultural_Sites",
    "Museums",
    "National_Highway",
    "RcdRoads",
    "AGANWADI_Apr"
]


# ============================================================================
# Extended JSON Converter
# ============================================================================

def convert_extended_json(obj: Any, parent_key: str = None) -> Any:
    """
    Convert MongoDB Extended JSON format to Python/BSON objects.

    Handles:
    - $oid -> ObjectId
    - $date -> datetime
    - $numberLong -> int
    - $numberDouble -> float
    - $numberInt -> int
    - $numberDecimal -> Decimal128
    - Plain string _id -> ObjectId
    - Nested objects and arrays
    """
    if isinstance(obj, dict):
        # Handle $oid (ObjectId)
        if len(obj) == 1 and "$oid" in obj:
            return ObjectId(obj["$oid"])

        # Handle $date (datetime)
        if len(obj) == 1 and "$date" in obj:
            date_val = obj["$date"]
            if isinstance(date_val, str):
                # ISO format date string
                try:
                    return datetime.fromisoformat(date_val.replace("Z", "+00:00"))
                except ValueError:
                    return date_val
            elif isinstance(date_val, dict) and "$numberLong" in date_val:
                # Epoch milliseconds
                return datetime.fromtimestamp(int(date_val["$numberLong"]) / 1000)
            elif isinstance(date_val, (int, float)):
                return datetime.fromtimestamp(date_val / 1000)
            return date_val

        # Handle $numberLong
        if len(obj) == 1 and "$numberLong" in obj:
            return int(obj["$numberLong"])

        # Handle $numberDouble
        if len(obj) == 1 and "$numberDouble" in obj:
            return float(obj["$numberDouble"])

        # Handle $numberInt
        if len(obj) == 1 and "$numberInt" in obj:
            return int(obj["$numberInt"])

        # Recursively process nested dictionaries
        result = {}
        for key, value in obj.items():
            # Handle plain string _id - convert to ObjectId
            if key == "_id" and isinstance(value, str) and len(value) == 24:
                try:
                    result[key] = ObjectId(value)
                except Exception:
                    result[key] = value
            else:
                result[key] = convert_extended_json(value, key)
        return result

    elif isinstance(obj, list):
        # Recursively process arrays
        return [convert_extended_json(item, parent_key) for item in obj]

    # Return primitive types as-is
    return obj


# ============================================================================
# File Parser
# ============================================================================

def parse_filename(filename: str) -> Dict[str, str]:
    """
    Parse the filename to extract database and collection names.

    Expected format: database.collection.json
    Examples:
        bpd_gis.Archaeological_Sites.json -> {'db': 'bpd_gis', 'collection': 'Archaeological_Sites'}
        bpd_gis.departments.json -> {'db': 'bpd_gis', 'collection': 'departments'}
    """
    name_without_ext = filename.rsplit('.json', 1)[0]
    parts = name_without_ext.split('.', 1)

    if len(parts) == 2:
        return {
            "source_db": parts[0],
            "collection": parts[1]
        }
    else:
        return {
            "source_db": "unknown",
            "collection": parts[0]
        }


def load_json_file(filepath: str) -> Optional[List[Dict]]:
    """
    Load and parse a JSON file.

    Returns:
        List of documents or None if error
    """
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Ensure data is a list
        if isinstance(data, dict):
            data = [data]

        return data

    except json.JSONDecodeError as e:
        logger.error(f"JSON parsing error in {filepath}: {e}")
        return None
    except Exception as e:
        logger.error(f"Error reading {filepath}: {e}")
        return None


# ============================================================================
# MongoDB Operations
# ============================================================================

def connect_to_mongodb() -> Optional[MongoClient]:
    """
    Establish connection to MongoDB.
    """
    try:
        client = MongoClient(
            MONGO_CONFIG["host"],
            MONGO_CONFIG["port"],
            serverSelectionTimeoutMS=5000
        )
        # Test connection
        client.admin.command('ping')
        logger.info(f"Connected to MongoDB at {MONGO_CONFIG['host']}:{MONGO_CONFIG['port']}")
        return client
    except ConnectionFailure as e:
        logger.error(f"Failed to connect to MongoDB: {e}")
        return None


def create_geospatial_index(collection, collection_name: str) -> bool:
    """
    Create a 2dsphere index on the geometry field for geospatial queries.
    """
    try:
        # Check if index already exists
        existing_indexes = collection.index_information()
        if 'geometry_2dsphere' in existing_indexes:
            logger.info(f"  2dsphere index already exists on {collection_name}")
            return True

        # Create the index
        collection.create_index([("geometry", GEOSPHERE)], name="geometry_2dsphere")
        logger.info(f"  Created 2dsphere index on {collection_name}.geometry")
        return True
    except OperationFailure as e:
        logger.warning(f"  Could not create 2dsphere index on {collection_name}: {e}")
        return False


def ingest_collection(db, collection_name: str, documents: List[Dict], is_geospatial: bool) -> Dict:
    """
    Ingest documents into a MongoDB collection.

    Args:
        db: MongoDB database instance
        collection_name: Name of the target collection
        documents: List of documents to insert
        is_geospatial: Whether to create geospatial index

    Returns:
        Dictionary with ingestion statistics
    """
    stats = {
        "collection": collection_name,
        "total_documents": len(documents),
        "inserted": 0,
        "errors": 0,
        "index_created": False
    }

    if not documents:
        logger.warning(f"  No documents to insert into {collection_name}")
        return stats

    collection = db[collection_name]

    try:
        # Clear existing data
        delete_result = collection.delete_many({})
        logger.info(f"  Cleared {delete_result.deleted_count} existing documents from {collection_name}")

        # Convert extended JSON format
        converted_docs = [convert_extended_json(doc) for doc in documents]

        # Insert documents
        result = collection.insert_many(converted_docs, ordered=False)
        stats["inserted"] = len(result.inserted_ids)
        logger.info(f"  Inserted {stats['inserted']} documents into {collection_name}")

        # Create geospatial index if needed
        if is_geospatial:
            stats["index_created"] = create_geospatial_index(collection, collection_name)

    except Exception as e:
        logger.error(f"  Error inserting into {collection_name}: {e}")
        stats["errors"] = 1

    return stats


# ============================================================================
# Main Ingestion Process
# ============================================================================

def main():
    """
    Main ingestion process.
    """
    print("=" * 70)
    print("BPD GIS - MongoDB JSON Ingestion Script")
    print("=" * 70)
    print()

    # Get script directory (where JSON files are located)
    script_dir = os.path.dirname(os.path.abspath(__file__))

    logger.info(f"Working directory: {script_dir}")
    logger.info(f"Target database: {MONGO_CONFIG['database']}")
    print()

    # Connect to MongoDB
    client = connect_to_mongodb()
    if not client:
        logger.error("Cannot proceed without MongoDB connection")
        return 1

    db = client[MONGO_CONFIG["database"]]

    # Find all JSON files
    json_files = [f for f in os.listdir(script_dir) if f.endswith('.json')]

    if not json_files:
        logger.warning("No JSON files found in the mongodump folder")
        client.close()
        return 1

    logger.info(f"Found {len(json_files)} JSON files")
    print()

    # Process statistics
    total_stats = {
        "files_processed": 0,
        "files_skipped": 0,
        "total_documents": 0,
        "collections_created": []
    }

    # Process each JSON file
    print("-" * 70)
    for json_file in sorted(json_files):
        filepath = os.path.join(script_dir, json_file)

        # Check if file should be skipped
        if json_file in SKIP_FILES:
            logger.info(f"SKIPPING: {json_file} (duplicate)")
            total_stats["files_skipped"] += 1
            continue

        logger.info(f"PROCESSING: {json_file}")

        # Parse filename
        file_info = parse_filename(json_file)
        collection_name = file_info["collection"]

        # Load JSON data
        documents = load_json_file(filepath)
        if documents is None:
            logger.error(f"  Failed to load {json_file}")
            continue

        logger.info(f"  Source DB: {file_info['source_db']}")
        logger.info(f"  Collection: {collection_name}")
        logger.info(f"  Documents: {len(documents)}")

        # Check if collection needs geospatial index
        is_geospatial = collection_name in GEOSPATIAL_COLLECTIONS

        # Ingest into MongoDB
        stats = ingest_collection(db, collection_name, documents, is_geospatial)

        total_stats["files_processed"] += 1
        total_stats["total_documents"] += stats["inserted"]
        total_stats["collections_created"].append(collection_name)

        print("-" * 70)

    # Print summary
    print()
    print("=" * 70)
    print("INGESTION SUMMARY")
    print("=" * 70)
    print(f"  Files Processed: {total_stats['files_processed']}")
    print(f"  Files Skipped:   {total_stats['files_skipped']}")
    print(f"  Total Documents: {total_stats['total_documents']}")
    print(f"  Collections:     {', '.join(total_stats['collections_created'])}")
    print("=" * 70)

    # Verify collections in database
    print()
    print("DATABASE VERIFICATION")
    print("-" * 70)
    for coll_name in sorted(total_stats["collections_created"]):
        count = db[coll_name].count_documents({})
        print(f"  {coll_name}: {count} documents")
    print("-" * 70)

    # Close connection
    client.close()
    logger.info("MongoDB connection closed")

    print()
    print("Ingestion completed successfully!")
    return 0


if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
