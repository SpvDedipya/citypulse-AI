"""
CityPulse AI — Phase 2
Spatial Intelligence Engine
Grid-based clustering of incidents by location, zone, junction, and corridor.
"""

import math
from collections import defaultdict
from typing import Optional

# Grid cell size in degrees (~1km at Bengaluru latitude)
GRID_SIZE = 0.009


def _grid_key(lat: float, lon: float) -> tuple:
    """Snap a lat/lon to the nearest grid cell."""
    return (round(lat / GRID_SIZE) * GRID_SIZE, round(lon / GRID_SIZE) * GRID_SIZE)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute distance in km between two lat/lon points."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def cluster_by_grid(records: list[dict]) -> dict:
    """Group records into spatial grid cells."""
    grid: dict[tuple, list] = defaultdict(list)
    for r in records:
        key = _grid_key(r["latitude"], r["longitude"])
        grid[key].append(r)
    return dict(grid)


def compute_hotspot_zones(records: list[dict], min_incidents: int = 5) -> list[dict]:
    """
    Identify geographic hotspot zones where incident density is high.
    Returns sorted list of hotspots with centroid and counts.
    """
    grid = cluster_by_grid(records)
    hotspots = []
    for (clat, clon), events in grid.items():
        if len(events) >= min_incidents:
            # Determine dominant zone name from records
            zone_counts: dict[str, int] = defaultdict(int)
            for e in events:
                z = e.get("zone") or e.get("police_station") or e.get("corridor") or "Unknown"
                zone_counts[z] += 1
            dominant_zone = max(zone_counts, key=lambda x: zone_counts[x])
            
            high_prio = sum(1 for e in events if e.get("priority") == "high")
            closure = sum(1 for e in events if e.get("requires_road_closure"))
            
            hotspots.append({
                "centroid_lat": round(clat, 6),
                "centroid_lon": round(clon, 6),
                "zone_name": dominant_zone,
                "incident_count": len(events),
                "high_priority_count": high_prio,
                "road_closure_count": closure,
                "density_score": round(len(events) / 10, 3),  # Normalized per 10
            })

    hotspots.sort(key=lambda x: x["incident_count"], reverse=True)
    return hotspots


def compute_high_density_intersections(records: list[dict], min_incidents: int = 3) -> list[dict]:
    """
    Find intersections (junctions) that appear multiple times in the dataset.
    """
    junction_counts: dict[str, list] = defaultdict(list)
    for r in records:
        junc = r.get("junction")
        if junc:
            junction_counts[junc].append(r)

    intersections = []
    for junc, events in junction_counts.items():
        if len(events) >= min_incidents:
            lats = [e["latitude"] for e in events]
            lons = [e["longitude"] for e in events]
            closures = sum(1 for e in events if e.get("requires_road_closure"))
            high_prio = sum(1 for e in events if e.get("priority") == "high")
            intersections.append({
                "junction": junc,
                "centroid_lat": round(sum(lats) / len(lats), 6),
                "centroid_lon": round(sum(lons) / len(lons), 6),
                "incident_count": len(events),
                "road_closure_count": closures,
                "high_priority_count": high_prio,
                "criticality_score": round(min((closures * 0.4 + high_prio * 0.3 + len(events) * 0.3) / 10, 1.0), 3),
            })

    intersections.sort(key=lambda x: x["criticality_score"], reverse=True)
    return intersections


def compute_corridor_stress(records: list[dict]) -> list[dict]:
    """
    Assess stress level of each corridor based on incident density and severity.
    """
    corridor_map: dict[str, list] = defaultdict(list)
    for r in records:
        corridor = r.get("corridor")
        if corridor and corridor.lower() not in ("non-corridor", "null", ""):
            corridor_map[corridor].append(r)

    stresses = []
    for corridor, events in corridor_map.items():
        closures = sum(1 for e in events if e.get("requires_road_closure"))
        high_prio = sum(1 for e in events if e.get("priority") == "high")
        breakdown = sum(1 for e in events if e.get("event_type") == "BREAKDOWN")
        accident = sum(1 for e in events if e.get("event_type") == "ACCIDENT")
        total = len(events)
        stress = min((closures * 0.35 + high_prio * 0.25 + accident * 0.25 + breakdown * 0.15) / max(total, 1), 1.0)
        stresses.append({
            "corridor": corridor,
            "total_incidents": total,
            "road_closures": closures,
            "high_priority": high_prio,
            "breakdowns": breakdown,
            "accidents": accident,
            "stress_score": round(stress, 3),
        })

    stresses.sort(key=lambda x: x["stress_score"], reverse=True)
    return stresses


if __name__ == "__main__":
    from dataIngestionService import load_and_clean
    records = load_and_clean()
    hotspots = compute_hotspot_zones(records)
    intersections = compute_high_density_intersections(records)
    corridors = compute_corridor_stress(records)
    print(f"Hotspot zones: {len(hotspots)}")
    print(f"High-density intersections: {len(intersections)}")
    print(f"Corridor stress points: {len(corridors)}")
    print("Top 3 hotspots:", hotspots[:3])
