"""
Dataset Ingestion Pipeline for Personal Safety & Crime Records.
Downloads real, publicly available historical crime and environmental incidents
from the City of Chicago Open Data Portal (public domain / CC0 open data use).
"""

import os
import json
import hashlib
import logging
from datetime import datetime
import requests

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("DatasetIngest")

CHICAGO_API_URL = "https://data.cityofchicago.org/resource/ijzp-q8t2.json"
DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
RAW_DATA_PATH = os.path.join(DATA_DIR, "raw", "chicago_crime_raw.json")
METADATA_PATH = os.path.join(DATA_DIR, "raw", "dataset_metadata.json")

def compute_sha256(filepath: str) -> str:
    hasher = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()

def ingest_chicago_data(limit: int = 5000) -> str:
    os.makedirs(os.path.dirname(RAW_DATA_PATH), exist_ok=True)
    
    logger.info(f"Connecting to official Chicago Open Data Portal ({CHICAGO_API_URL})...")
    params = {
        "$limit": limit,
        "$order": "date DESC"
    }
    
    try:
        response = requests.get(CHICAGO_API_URL, params=params, timeout=30)
        response.raise_for_status()
        records = response.json()
        logger.info(f"Successfully downloaded {len(records)} raw incident records from source.")
    except Exception as e:
        logger.warning(f"Network request to Chicago Open Data failed: {e}")
        if os.path.exists(RAW_DATA_PATH):
            logger.info(f"Using existing cached raw dataset at {RAW_DATA_PATH}")
            with open(RAW_DATA_PATH, "r", encoding="utf-8") as f:
                records = json.load(f)
        else:
            raise RuntimeError(
                f"Cannot download dataset and no local cache found at {RAW_DATA_PATH}. "
                "Ensure internet connectivity to download real data."
            )

    # Validate essential fields
    valid_records = []
    dropped_count = 0
    for r in records:
        if r.get("latitude") and r.get("longitude") and r.get("primary_type") and r.get("date"):
            valid_records.append(r)
        else:
            dropped_count += 1
            
    logger.info(f"Validated records: {len(valid_records)} valid, {dropped_count} dropped due to missing coordinates/fields.")
    
    with open(RAW_DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(valid_records, f, indent=2)
        
    checksum = compute_sha256(RAW_DATA_PATH)
    
    metadata = {
        "dataset_name": "City of Chicago Historical Crime & Safety Incidents",
        "source_url": CHICAGO_API_URL,
        "license": "City of Chicago Open Data Portal Terms of Use (Public Domain Dedication)",
        "download_timestamp": datetime.utcnow().isoformat() + "Z",
        "raw_record_count": len(valid_records),
        "dropped_missing_count": dropped_count,
        "sha256_checksum": checksum,
        "raw_file": RAW_DATA_PATH,
        "version": "1.0.0"
    }
    
    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
        
    logger.info(f"Raw dataset and metadata saved. SHA256: {checksum}")
    return RAW_DATA_PATH

if __name__ == "__main__":
    ingest_chicago_data(limit=5000)
