"""
CityPulse AI — Phase 2
City Intelligence Aggregation Service
Produces hotspotZones, blockedCorridors, riskZones, safeCorridors, peakIncidentWindows.
"""

from collections import defaultdict


def _classify_zone_risk(incident_count: int, high_prio: int, closures: int) -> str:
    score = (closures * 0.4 + high_prio * 0.35 + incident_count * 0.25) / max(incident_count, 1)
    if score >= 0.65:  return "HIGH"
    if score >= 0.35:  return "MEDIUM"
    return "LOW"


def build_city_intelligence(
    events: list[dict],
    hotspot_zones: list[dict],
    high_density_intersections: list[dict],
    corridor_stress: list[dict],
    peak_hours: list[dict],
    active_resolved_ratio: dict,
    recurring_windows: list[dict],
    avg_duration_by_type: dict,
    simulation_results: list[dict] = None,
    explanation_layer: list[str] = None,
) -> dict:
    """
    Aggregate all intelligence layers into a single city-level intelligence document.
    """

    # ── Risk Zones (from events, grouped by zone) ──────────────────────────
    zone_events: dict[str, list] = defaultdict(list)
    for e in events:
        zone_events[e.get("zone", "Unknown")].append(e)

    risk_zones = []
    for zone, evts in zone_events.items():
        high_prio = sum(1 for e in evts if e.get("priority") == "high")
        closures = sum(1 for e in evts if e.get("requires_road_closure"))
        avg_risk = round(sum(e.get("risk_score", 0) for e in evts) / len(evts), 4)
        risk_level = _classify_zone_risk(len(evts), high_prio, closures)
        risk_zones.append({
            "zone": zone,
            "incident_count": len(evts),
            "high_priority_count": high_prio,
            "road_closure_count": closures,
            "average_risk_score": avg_risk,
            "risk_level": risk_level,
        })
    risk_zones.sort(key=lambda x: x["average_risk_score"], reverse=True)

    # ── Blocked Corridors ───────────────────────────────────────────────────
    blocked = [
        {
            "corridor": c["corridor"],
            "stress_score": c["stress_score"],
            "road_closures": c["road_closures"],
            "total_incidents": c["total_incidents"],
            "status": "BLOCKED" if c["road_closures"] > 0 else "STRESSED",
        }
        for c in corridor_stress
        if c["stress_score"] >= 0.3 or c["road_closures"] > 0
    ]

    # ── Safe Corridors (low stress, no closures) ────────────────────────────
    safe = [
        {
            "corridor": c["corridor"],
            "stress_score": c["stress_score"],
            "total_incidents": c["total_incidents"],
            "status": "CLEAR",
        }
        for c in corridor_stress
        if c["stress_score"] < 0.3 and c["road_closures"] == 0
    ]

    # ── Summary Statistics ──────────────────────────────────────────────────
    total_events = len(events)
    high_sev = sum(1 for e in events if e.get("severity") == "HIGH")
    med_sev = sum(1 for e in events if e.get("severity") == "MEDIUM")
    low_sev = sum(1 for e in events if e.get("severity") == "LOW")
    avg_global_risk = round(sum(e.get("risk_score", 0) for e in events) / max(total_events, 1), 4)

    # ── Event type breakdown ────────────────────────────────────────────────
    type_counts: dict[str, int] = defaultdict(int)
    for e in events:
        type_counts[e.get("event_type", "UNKNOWN")] += 1

    return {
        "metadata": {
            "generated_at": __import__("datetime").datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": "ASTRAM_DATA",
            "total_events_processed": total_events,
            "dataset": "Bengaluru Urban Incident Dataset",
        },
        "summary": {
            "total_events": total_events,
            "high_severity_events": high_sev,
            "medium_severity_events": med_sev,
            "low_severity_events": low_sev,
            "average_global_risk_score": avg_global_risk,
            "active_vs_resolved": active_resolved_ratio,
            "average_duration_by_type_minutes": avg_duration_by_type,
            "event_type_breakdown": dict(type_counts),
        },
        "hotspotZones": hotspot_zones[:20],
        "riskZones": risk_zones[:30],
        "blockedCorridors": blocked,
        "safeCorridors": safe,
        "highDensityIntersections": high_density_intersections[:20],
        "corridorStress": corridor_stress,
        "peakIncidentWindows": {
            "by_hour": peak_hours[:10],
            "recurring_zone_windows": recurring_windows,
        },
        "simulationResults": simulation_results or [],
        "explanationLayer": explanation_layer or [],
    }


if __name__ == "__main__":
    print("cityIntelligenceService loaded.")
