"""
CityPulse AI — Phase 2
Data Ingestion Service
Loads, cleans, and normalizes the raw ASTRAM CSV dataset.
"""

import csv
import math
import re
from datetime import datetime, timezone
from typing import Optional


DATASET_PATH = "../backend/data/astram_dataset.csv"

# Event cause → normalized event_type mapping
EVENT_TYPE_MAP = {
    "vehicle_breakdown": "BREAKDOWN",
    "accident": "ACCIDENT",
    "tree_fall": "ROAD_BLOCK",
    "water_logging": "ROAD_BLOCK",
    "pot_holes": "ROAD_BLOCK",
    "public_event": "ROAD_BLOCK",
    "road_block": "ROAD_BLOCK",
    "others": "UNKNOWN",
    "": "UNKNOWN",
}


def normalize_event_type(event_cause: str) -> str:
    cause = event_cause.strip().lower() if event_cause else ""
    return EVENT_TYPE_MAP.get(cause, "UNKNOWN")


def parse_datetime(value: str) -> Optional[str]:
    """Parse a datetime string into ISO 8601 UTC format. Returns None if invalid."""
    if not value or value.strip().upper() in ("NULL", "NONE", ""):
        return None
    # Strip timezone offset variants like +00, +05:30
    value = value.strip()
    # Try multiple formats
    formats = [
        "%Y-%m-%d %H:%M:%S.%f%z",
        "%Y-%m-%d %H:%M:%S%z",
        "%Y-%m-%dT%H:%M:%S.%f%z",
        "%Y-%m-%dT%H:%M:%S%z",
        "%Y-%m-%d %H:%M:%S.%f+00",
        "%Y-%m-%d %H:%M:%S+00",
    ]
    # Normalize the +00 suffix that Python strptime can't parse
    value_norm = re.sub(r'\+00$', '+00:00', value)
    value_norm = re.sub(r'\+00:00$', '+00:00', value_norm)
    for fmt in formats:
        try:
            dt = datetime.strptime(value_norm, fmt)
            return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        except (ValueError, TypeError):
            continue
    # Last resort: try dateutil if available
    try:
        from dateutil import parser as dparser
        dt = dparser.parse(value)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return None


def safe_float(value: str) -> Optional[float]:
    try:
        f = float(value)
        return f if not math.isnan(f) and not math.isinf(f) else None
    except (ValueError, TypeError):
        return None


class DataIngestionService:
    """
    Stateful service to load, clean, and cache the raw ASTRAM CSV dataset.
    """
    def __init__(self, default_path: str = DATASET_PATH):
        self.default_path = default_path
        self._cached_records = []

    def load_and_clean(self, dataset_path: str = None) -> list[dict]:
        path = dataset_path or self.default_path
        records = []
        with open(path, newline="", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                lat = safe_float(row.get("latitude", ""))
                lon = safe_float(row.get("longitude", ""))

                # Drop rows with no valid coordinates
                if lat is None or lon is None:
                    continue
                # Drop rows where coordinates are exactly (0,0) — invalid
                if lat == 0.0 and lon == 0.0:
                    continue

                # Normalize timestamps
                start_dt = parse_datetime(row.get("start_datetime", ""))
                end_dt = parse_datetime(row.get("end_datetime", ""))
                modified_dt = parse_datetime(row.get("modified_datetime", ""))

                # Normalize event type
                event_cause = row.get("event_cause", "").strip().lower()
                event_type = normalize_event_type(event_cause)

                # Normalize boolean fields
                requires_closure_raw = row.get("requires_road_closure", "FALSE").strip().upper()
                requires_closure = requires_closure_raw in ("TRUE", "1", "YES")

                # Normalize priority
                priority_raw = row.get("priority", "").strip().lower()
                priority = priority_raw if priority_raw in ("high", "medium", "low") else "low"

                # Zone and junction — fill missing with clustering fallback label
                def clean_field(val):
                    if not val:
                        return None
                    v = val.strip()
                    if v.upper() in ("NULL", "NONE", ""):
                        return None
                    return v

                zone = clean_field(row.get("zone"))
                junction = clean_field(row.get("junction"))
                corridor = clean_field(row.get("corridor"))
                police_station = clean_field(row.get("police_station"))
                status = row.get("status", "").strip().lower()

                record = {
                    "id": row.get("id", "").strip(),
                    "event_type_raw": row.get("event_type", "").strip(),
                    "event_cause": event_cause,
                    "event_type": event_type,
                    "latitude": lat,
                    "longitude": lon,
                    "requires_road_closure": requires_closure,
                    "start_datetime": start_dt,
                    "end_datetime": end_dt,
                    "modified_datetime": modified_dt,
                    "status": status,
                    "priority": priority,
                    "corridor": corridor,
                    "zone": zone,
                    "junction": junction,
                    "police_station": police_station,
                }
                records.append(record)

        self._cached_records = records
        return records

    def get_cached_records(self) -> list[dict]:
        """Returns already loaded records or loads them from default path if cache is empty."""
        if not self._cached_records:
            return self.load_and_clean()
        return self._cached_records

    def reload(self, dataset_path: str = None) -> list[dict]:
        """Force reload dataset from specified path or default path."""
        return self.load_and_clean(dataset_path)


# Keep module-level function for backward compatibility
_default_ingestor = DataIngestionService()

def load_and_clean(dataset_path: str = DATASET_PATH) -> list[dict]:
    return _default_ingestor.load_and_clean(dataset_path)


if __name__ == "__main__":
    data = load_and_clean()
    print(f"Loaded {len(data)} clean records from ASTRAM dataset.")
    # Show sample
    for r in data[:3]:
        print(r)
