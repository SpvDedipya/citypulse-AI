"""
CityPulse AI — Phase 2
Risk Scoring Engine
Computes normalized risk_score (0.0 – 1.0) for each event using multiple heuristic factors.
"""

from collections import defaultdict


# Severity weight by event type
EVENT_TYPE_SEVERITY = {
    "ACCIDENT":   0.90,
    "ROAD_BLOCK": 0.65,
    "BREAKDOWN":  0.45,
    "UNKNOWN":    0.20,
}

# Priority weight
PRIORITY_WEIGHT = {
    "high":   1.0,
    "medium": 0.55,
    "low":    0.20,
}


def _compute_zone_recurrence(records: list[dict]) -> dict[str, float]:
    """
    For each zone, compute a normalized recurrence score based on incident frequency.
    """
    zone_counts: dict[str, int] = defaultdict(int)
    for r in records:
        z = r.get("zone") or r.get("police_station") or r.get("corridor") or "Unknown"
        zone_counts[z] += 1

    max_count = max(zone_counts.values()) if zone_counts else 1
    return {z: round(c / max_count, 4) for z, c in zone_counts.items()}


def _compute_junction_criticality(records: list[dict]) -> dict[str, float]:
    """
    For each junction, compute a criticality score based on closure + priority incidents.
    """
    junc_score: dict[str, float] = defaultdict(float)
    junc_count: dict[str, int] = defaultdict(int)
    for r in records:
        junc = r.get("junction")
        if junc:
            junc_count[junc] += 1
            junc_score[junc] += (1.0 if r.get("requires_road_closure") else 0.0)
            junc_score[junc] += PRIORITY_WEIGHT.get(r.get("priority", "low"), 0.2)

    max_score = max(junc_score.values()) if junc_score else 1
    return {j: round(s / max_score, 4) for j, s in junc_score.items()}


def _compute_duration_score(record: dict) -> float:
    """
    Derive a duration score. Events without end_datetime (still active) get high score.
    """
    from datetime import datetime, timezone
    start_str = record.get("start_datetime")
    end_str = record.get("end_datetime")
    if not start_str:
        return 0.5
    if not end_str:
        # Still active — maximum impact
        return 1.0
    try:
        start = datetime.strptime(start_str, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        end = datetime.strptime(end_str, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        dur_min = (end - start).total_seconds() / 60
        # Normalize: >180 min = 1.0, <10 min = 0.1
        return round(min(max(dur_min / 180, 0.1), 1.0), 4)
    except Exception:
        return 0.5


def score_events(records: list[dict]) -> list[dict]:
    """
    Compute risk_score for each record using 5 explainable factors:
      - severity (30% weight) - derived from priority & event type
      - duration_factor (20% weight) - derived from incident duration
      - zone_criticality (15% weight) - derived from junction criticality
      - recurrence_factor (15% weight) - derived from zone recurrence
      - road_closure_weight (20% weight) - derived from requires_road_closure
    Returns records with risk_score, risk_breakdown, and severity classification.
    """
    zone_recurrence = _compute_zone_recurrence(records)
    junction_criticality = _compute_junction_criticality(records)

    scored = []
    for r in records:
        zone = r.get("zone") or r.get("police_station") or r.get("corridor") or "Unknown"
        junction = r.get("junction") or ""

        # Factor components
        f_priority = PRIORITY_WEIGHT.get(r.get("priority", "low"), 0.2)
        f_type = EVENT_TYPE_SEVERITY.get(r.get("event_type", "UNKNOWN"), 0.2)
        f_severity = 0.5 * f_priority + 0.5 * f_type

        f_duration = _compute_duration_score(r)
        f_junction = junction_criticality.get(junction, 0.0)
        f_recurrence = zone_recurrence.get(zone, 0.1)
        f_closure = 1.0 if r.get("requires_road_closure") else 0.0

        # Weighted contributions
        w_severity = round(f_severity * 0.30, 4)
        w_duration = round(f_duration * 0.20, 4)
        w_zone = round(f_junction * 0.15, 4)
        w_recurrence = round(f_recurrence * 0.15, 4)
        w_closure = round(f_closure * 0.20, 4)

        # Sum factors and enforce bounds
        risk_score = round(min(max(w_severity + w_duration + w_zone + w_recurrence + w_closure, 0.0), 1.0), 4)

        # Severity classification
        if risk_score >= 0.70:
            severity = "HIGH"
        elif risk_score >= 0.40:
            severity = "MEDIUM"
        else:
            severity = "LOW"

        entry = dict(r)
        entry["risk_score"] = risk_score
        entry["severity"] = severity
        entry["risk_breakdown"] = {
            "score": risk_score,
            "factors": {
                "severity": w_severity,
                "duration": w_duration,
                "zone": w_zone,
                "recurrence": w_recurrence,
                "road_closure": w_closure
            }
        }
        scored.append(entry)

    return scored


if __name__ == "__main__":
    import sys
    sys.path.insert(0, ".")
    from services.dataIngestionService import load_and_clean
    records = load_and_clean()
    scored = score_events(records)
    high = [s for s in scored if s["severity"] == "HIGH"]
    print(f"Scored {len(scored)} events. HIGH severity: {len(high)}")
    print("Sample:", scored[0])
