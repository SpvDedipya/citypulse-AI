"""
CityPulse AI — Phase 2
AI Input Preparation Layer
Normalizes structured events into AI-ready weighted feature vectors.
"""

from datetime import datetime, timezone


# Zone importance weights (derived from ASTRAM data zone frequency analysis)
HIGH_IMPORTANCE_ZONES = {
    "Mahadevapura", "Whitefield", "K.R. Pura", "Hebbal", "Kodigehalli",
    "Hennuru", "HSR Layout", "Madiwala", "Jayanagara", "Shivajinagar",
    "Cubbon Park", "Sadashivanagar", "Wilson Garden", "Byatarayanapura",
    "Hebbala", "Halasur", "HAL Old Airport", "Peenya",
}

MEDIUM_IMPORTANCE_ZONES = {
    "Kengeri", "Jeevanbheemanagar", "Mico Layout", "Koramangala",
    "BTM Layout", "Electronic City", "Bommanahalli", "Yelahanka",
}

TIME_WEIGHTS = {
    "EARLY_MORNING": 0.55,
    "MORNING":       0.85,
    "AFTERNOON":     0.65,
    "EVENING_PEAK":  1.00,
    "NIGHT":         0.70,
    "LATE_NIGHT":    0.45,
    "UNKNOWN":       0.50,
}

EVENT_TYPE_WEIGHTS = {
    "ACCIDENT":   1.00,
    "ROAD_BLOCK": 0.75,
    "BREAKDOWN":  0.55,
    "UNKNOWN":    0.25,
}


def _encode_zone_importance(zone: str) -> float:
    if zone in HIGH_IMPORTANCE_ZONES:   return 1.0
    if zone in MEDIUM_IMPORTANCE_ZONES: return 0.60
    return 0.30


def _encode_junction_criticality(junction: str, criticality_map: dict) -> float:
    return criticality_map.get(junction, 0.1) if junction else 0.0


def prepare_ai_input(event: dict, junction_criticality_map: dict = None) -> dict:
    """
    Transform a structured event into an AI-ready normalized feature vector.

    Parameters:
        event: Structured CityPulse event dict
        junction_criticality_map: Precomputed junction criticality scores

    Returns:
        ai_input: Normalized feature object ready for model consumption
    """
    if junction_criticality_map is None:
        junction_criticality_map = {}

    zone = event.get("zone", "Unknown")
    junction = event.get("junction", "")
    event_type = event.get("event_type", "UNKNOWN")
    time_of_day = event.get("time_of_day", "UNKNOWN")

    scaled_risk = round(event.get("risk_score", 0.0), 4)
    zone_importance = _encode_zone_importance(zone)
    time_weight = TIME_WEIGHTS.get(time_of_day, 0.5)
    junction_crit = _encode_junction_criticality(junction, junction_criticality_map)
    type_weight = EVENT_TYPE_WEIGHTS.get(event_type, 0.25)
    closure_flag = 1.0 if event.get("requires_road_closure") else 0.0

    # Composite AI score (final weighted fusion)
    ai_composite = round(
        scaled_risk     * 0.30 +
        zone_importance * 0.20 +
        time_weight     * 0.20 +
        type_weight     * 0.15 +
        junction_crit   * 0.10 +
        closure_flag    * 0.05,
        4
    )

    return {
        "event_id": event.get("event_id", ""),
        "features": {
            "scaled_risk_score":      scaled_risk,
            "zone_importance":        round(zone_importance, 4),
            "time_of_day_weight":     round(time_weight, 4),
            "junction_criticality":   round(junction_crit, 4),
            "event_type_weight":      round(type_weight, 4),
            "road_closure_flag":      closure_flag,
        },
        "ai_composite_score":  ai_composite,
        "priority_flag":  event.get("severity", "LOW"),
        "ready_for_model": True,
    }


def prepare_batch_ai_inputs(events: list[dict], junction_criticality_map: dict = None) -> list[dict]:
    """Prepare AI inputs for all events."""
    return [prepare_ai_input(e, junction_criticality_map) for e in events]


if __name__ == "__main__":
    sample_event = {
        "event_id": "FKID000000",
        "event_type": "BREAKDOWN",
        "zone": "Peenya",
        "junction": "PeenyaJunc",
        "risk_score": 0.72,
        "severity": "HIGH",
        "requires_road_closure": False,
        "time_of_day": "EVENING_PEAK",
    }
    result = prepare_ai_input(sample_event)
    print("AI Input:", result)
