"""
CityPulse AI — Phase 2
Fallback Data Generator
Used ONLY when dataset fails to load. Never used in final output logic.
"""

from datetime import datetime, timezone

FALLBACK_EVENTS = [
    {
        "event_id": "FALLBACK_001",
        "event_type": "BREAKDOWN",
        "event_cause": "vehicle_breakdown",
        "zone": "Bengaluru Central",
        "junction": "",
        "corridor": "Non-corridor",
        "police_station": "Cubbon Park",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "end_datetime": "",
        "status": "active",
        "risk_score": 0.42,
        "severity": "MEDIUM",
        "requires_road_closure": False,
        "confidence": 0.55,
        "priority": "low",
        "time_of_day": "UNKNOWN",
        "source": "FALLBACK_SYNTHETIC",
    },
    {
        "event_id": "FALLBACK_002",
        "event_type": "ROAD_BLOCK",
        "event_cause": "water_logging",
        "zone": "Whitefield",
        "junction": "",
        "corridor": "ORR East 2",
        "police_station": "Mahadevapura",
        "latitude": 12.9698,
        "longitude": 77.7499,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "end_datetime": "",
        "status": "active",
        "risk_score": 0.60,
        "severity": "MEDIUM",
        "requires_road_closure": False,
        "confidence": 0.55,
        "priority": "low",
        "time_of_day": "UNKNOWN",
        "source": "FALLBACK_SYNTHETIC",
    },
]

FALLBACK_INTELLIGENCE = {
    "metadata": {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "FALLBACK_SYNTHETIC",
        "total_events_processed": 2,
        "dataset": "Synthetic Debug Data — Real dataset unavailable",
    },
    "summary": {
        "total_events": 2,
        "high_severity_events": 0,
        "medium_severity_events": 2,
        "low_severity_events": 0,
        "average_global_risk_score": 0.51,
    },
    "hotspotZones": [],
    "riskZones": [],
    "blockedCorridors": [],
    "safeCorridors": [],
    "highDensityIntersections": [],
    "peakIncidentWindows": {"by_hour": [], "recurring_zone_windows": []},
}


def get_fallback_events():
    return FALLBACK_EVENTS


def get_fallback_intelligence():
    return FALLBACK_INTELLIGENCE
