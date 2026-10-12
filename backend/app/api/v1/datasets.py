"""
Dataset & Data Quality Inspection Endpoints.
"""

import os
import json
from fastapi import APIRouter, HTTPException, status
from ...core.config import settings

router = APIRouter(prefix="/datasets", tags=["Datasets"])

DATA_QUALITY_FILE = os.path.join(settings.DATA_DIR, "processed", "data_quality_report.json")
METADATA_FILE = os.path.join(settings.DATA_DIR, "raw", "dataset_metadata.json")

@router.get("/")
def get_dataset_info():
    if not os.path.exists(DATA_QUALITY_FILE):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset quality report not found.")

    with open(DATA_QUALITY_FILE, "r", encoding="utf-8") as f:
        quality_data = json.load(f)

    meta_data = {}
    if os.path.exists(METADATA_FILE):
        with open(METADATA_FILE, "r", encoding="utf-8") as f:
            meta_data = json.load(f)

    return {
        "dataset_name": quality_data.get("dataset_name", "Chicago Historical Safety Dataset"),
        "source": meta_data.get("source_url", "https://data.cityofchicago.org/resource/ijzp-q8t2.json"),
        "license": meta_data.get("license", "Public Domain Dedication (CC0)"),
        "sha256_checksum": meta_data.get("sha256_checksum"),
        "total_records": quality_data.get("total_records_processed", 0),
        "train_records": quality_data.get("train_records", 0),
        "val_records": quality_data.get("val_records", 0),
        "test_records": quality_data.get("test_records", 0),
        "features": quality_data.get("feature_names", []),
        "target_distribution": quality_data.get("target_distribution", {}),
        "data_leakage_checks": quality_data.get("data_leakage_checks", {}),
        "quality_report": quality_data
    }
