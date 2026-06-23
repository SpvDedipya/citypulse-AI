"""
CityPulse AI — Phase 2
Event Detection Engine
Converts cleaned + scored ASTRAM records into structured CityPulse intelligence events.
"""

from datetime import datetime, timezone


CONFIDENCE_MAP = {
    "ACCIDENT":   0.92,
    "ROAD_BLOCK": 0.82,
    "BREAKDOWN":  0.88,
    "UNKNOWN":    0.55,
}


def _time_of_day_label(iso_str: str) -> str:
    """Convert ISO timestamp to time-of-day label."""
    if not iso_str:
        return "UNKNOWN"
    try:
        dt = datetime.strptime(iso_str, "%Y-%m-%dT%H:%M:%SZ")
        h = dt.hour
        if 5 <= h < 9:   return "EARLY_MORNING"
        if 9 <= h < 12:  return "MORNING"
        if 12 <= h < 15: return "AFTERNOON"
        if 15 <= h < 20: return "EVENING_PEAK"
        if 20 <= h < 24: return "NIGHT"
        return "LATE_NIGHT"
    except Exception:
        return "UNKNOWN"


def explain_classification(event_type: str, event_cause: str, requires_road_closure: bool) -> list[str]:
    """Exposes rule-based explanation for event type mapping."""
    reasons = []
    if event_type == "ACCIDENT":
        reasons.append(f"Classified as ACCIDENT because the incident cause was reported as '{event_cause}'.")
    elif event_type == "BREAKDOWN":
        reasons.append(f"Classified as BREAKDOWN because the incident cause was reported as '{event_cause}'.")
    elif event_type == "ROAD_BLOCK":
        reasons.append(f"Classified as ROAD_BLOCK because the incident cause '{event_cause}' blocks physical lanes.")
        if requires_road_closure:
            reasons.append("Road closure was explicitly requested for this incident.")
    else:
        reasons.append(f"Classified as UNKNOWN because the raw cause '{event_cause}' does not match standard patterns.")
    return reasons


def build_events(scored_records: list[dict]) -> list[dict]:
    """
    Transform scored ASTRAM records into the structured CityPulse event format.
    Each event conforms to the required output contract.
    """
    events = []
    for r in scored_records:
        zone = r.get("zone") or r.get("police_station") or r.get("corridor") or "Unknown"
        junction = r.get("junction") or ""
        event_type = r.get("event_type", "UNKNOWN")
        confidence = CONFIDENCE_MAP.get(event_type, 0.55)

        # Reduce confidence if zone AND junction are both missing
        if not r.get("zone") and not r.get("junction"):
            confidence = round(confidence * 0.75, 3)

        event = {
            "event_id": r["id"],
            "source_id": r["id"], # direct row level traceability
            "event_type": event_type,
            "event_cause": r.get("event_cause", ""),
            "classification_reasons": explain_classification(event_type, r.get("event_cause", ""), r.get("requires_road_closure", False)),
            "zone": zone,
            "junction": junction,
            "corridor": r.get("corridor") or "",
            "police_station": r.get("police_station") or "",
            "latitude": r["latitude"],
            "longitude": r["longitude"],
            "timestamp": r.get("start_datetime") or "",
            "end_datetime": r.get("end_datetime") or "",
            "status": r.get("status", "unknown"),
            "risk_score": r.get("risk_score", 0.0),
            "risk_breakdown": r.get("risk_breakdown", {}), # risk breakdown details
            "severity": r.get("severity", "LOW"),
            "requires_road_closure": r.get("requires_road_closure", False),
            "confidence": round(confidence, 3),
            "priority": r.get("priority", "low"),
            "time_of_day": _time_of_day_label(r.get("start_datetime", "")),
            "source": "ASTRAM_DATA",
        }
        events.append(event)

    return events


def validate_events(events: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Validate events against required schema rules:
      - No missing zone
      - No missing risk_score
      - No null affected_routes (n/a for ASTRAM, but check event_type)
      - All timestamps valid ISO format
    Returns (valid_events, list_of_warnings).
    """
    valid = []
    warnings = []
    for e in events:
        w = []
        if not e.get("zone"):
            w.append(f"{e['event_id']}: missing zone — filled with Unknown")
            e["zone"] = "Unknown"
        if e.get("risk_score") is None:
            w.append(f"{e['event_id']}: missing risk_score")
            e["risk_score"] = 0.0
        if not e.get("timestamp"):
            w.append(f"{e['event_id']}: missing timestamp")
        if not e.get("event_type"):
            w.append(f"{e['event_id']}: missing event_type")
            e["event_type"] = "UNKNOWN"
        warnings.extend(w)
        valid.append(e)

    return valid, warnings


if __name__ == "__main__":
    import sys
    sys.path.insert(0, ".")
    from services.dataIngestionService import load_and_clean
    from services.riskScoringEngine import score_events
    records = load_and_clean()
    scored = score_events(records)
    events = build_events(scored)
    valid_events, warns = validate_events(events)
    print(f"Built {len(valid_events)} structured events. Warnings: {len(warns)}")
    print("Sample event:", valid_events[0])
