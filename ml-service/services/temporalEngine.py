"""
CityPulse AI — Phase 2
Temporal Intelligence Engine
Computes peak incident hours, duration, active/resolved ratios, and recurring windows.
"""

from collections import defaultdict
from datetime import datetime, timezone


def _parse_iso(dt_str: str):
    """Parse ISO 8601 UTC string into datetime object."""
    if not dt_str:
        return None
    try:
        return datetime.strptime(dt_str, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except Exception:
        return None


def compute_peak_incident_hours(records: list[dict]) -> list[dict]:
    """
    Count incidents per hour of day (0-23) across entire dataset.
    Returns list of {hour, count, percentage} sorted by count descending.
    """
    hour_counts: dict[int, int] = defaultdict(int)
    total = 0
    for r in records:
        dt = _parse_iso(r.get("start_datetime"))
        if dt:
            hour_counts[dt.hour] += 1
            total += 1

    result = []
    for hour in range(24):
        count = hour_counts.get(hour, 0)
        result.append({
            "hour": hour,
            "label": f"{hour:02d}:00 – {hour:02d}:59",
            "incident_count": count,
            "percentage": round((count / total * 100) if total else 0, 2),
        })
    result.sort(key=lambda x: x["incident_count"], reverse=True)
    return result


def compute_incident_durations(records: list[dict]) -> list[dict]:
    """
    Compute duration (minutes) between start and end for resolved/closed events.
    Returns list of {id, event_type, zone, duration_minutes}.
    """
    durations = []
    for r in records:
        start = _parse_iso(r.get("start_datetime"))
        end = _parse_iso(r.get("end_datetime"))
        if start and end and end > start:
            dur_min = round((end - start).total_seconds() / 60, 1)
            durations.append({
                "id": r["id"],
                "event_type": r["event_type"],
                "zone": r.get("zone") or r.get("police_station") or "Unknown",
                "duration_minutes": dur_min,
            })
    return durations


def compute_average_duration_by_type(records: list[dict]) -> dict:
    """
    Average resolution time per event type in minutes.
    """
    durations = compute_incident_durations(records)
    type_times: dict[str, list] = defaultdict(list)
    for d in durations:
        type_times[d["event_type"]].append(d["duration_minutes"])

    avg_by_type = {}
    for etype, times in type_times.items():
        avg_by_type[etype] = round(sum(times) / len(times), 1) if times else 0.0
    return avg_by_type


def compute_active_resolved_ratio(records: list[dict]) -> dict:
    """
    Compute ratio of active vs resolved vs closed incidents.
    """
    counts: dict[str, int] = defaultdict(int)
    for r in records:
        status = r.get("status", "unknown").strip().lower()
        counts[status] += 1

    total = len(records)
    return {
        "total": total,
        "breakdown": {
            status: {
                "count": count,
                "percentage": round((count / total * 100) if total else 0, 2),
            }
            for status, count in counts.items()
        },
    }


def compute_recurring_time_windows(records: list[dict], top_n: int = 5) -> list[dict]:
    """
    Find time windows (hour buckets) with high incident recurrence per zone.
    Returns top N zone+hour pairs with highest frequency.
    """
    zone_hour: dict[tuple, int] = defaultdict(int)
    for r in records:
        dt = _parse_iso(r.get("start_datetime"))
        zone = r.get("zone") or r.get("corridor") or r.get("police_station") or "Unknown"
        if dt and zone:
            zone_hour[(zone, dt.hour)] += 1

    sorted_windows = sorted(zone_hour.items(), key=lambda x: x[1], reverse=True)
    return [
        {
            "zone": zh[0],
            "hour": zh[1],
            "label": f"{zh[1]:02d}:00 – {zh[1]:02d}:59",
            "incident_count": count,
        }
        for (zh, count) in sorted_windows[:top_n]
    ]


if __name__ == "__main__":
    import sys
    sys.path.insert(0, ".")
    from services.dataIngestionService import load_and_clean
    records = load_and_clean()
    peak = compute_peak_incident_hours(records)
    ratio = compute_active_resolved_ratio(records)
    avg_dur = compute_average_duration_by_type(records)
    windows = compute_recurring_time_windows(records)
    print("Top 5 peak hours:", peak[:5])
    print("Status ratio:", ratio)
    print("Avg duration by type:", avg_dur)
    print("Recurring windows:", windows)
