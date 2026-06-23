"""
CityPulse AI — Phase 3
Explanation Engine
Provides human-explainable AI decision traces showing why risk score was assigned,
contributing factors, and historical similarities.
"""

class ExplanationEngine:
    def __init__(self, records: list[dict]):
        self.records = records

    def explain_event(self, event: dict) -> list[str]:
        """
        Generate explanations for why an event got its risk score.
        Returns a list of explanation strings containing top factors, why it happened,
        and historical similarity profiles.
        """
        risk_breakdown = event.get("risk_breakdown", {})
        factors = risk_breakdown.get("factors", {})

        # Sort factors by their contribution value to identify top items
        sorted_factors = sorted(factors.items(), key=lambda x: x[1], reverse=True)
        top_factors = sorted_factors[:3]

        explanations = []

        # 1. Top contributing factors explanation
        factor_explanations = {
            "severity": "High baseline severity classification based on incident type and priority",
            "duration": "Extended incident duration increases local bottleneck recovery time",
            "zone": "Intersection stress level is elevated due to neighboring congestion",
            "recurrence": "High density of repeated events in the same zone corridor",
            "road_closure": "Physical lane or road closure restricts vehicle throughput capacity"
        }

        for name, val in top_factors:
            if val > 0.05 and len(explanations) < 2:
                explanations.append(factor_explanations.get(name, f"High risk factor weight on {name}"))

        # 2. Why prediction happened context
        if event.get("requires_road_closure"):
            explanations.append("Road closure blocks traffic lanes, multiplying delay factors")
        elif event.get("priority") == "high":
            explanations.append("Priority deployment flagged by Traffic Police Command")
        elif event.get("time_of_day") in ("EVENING_PEAK", "MORNING"):
            explanations.append("Peak commuting hour overlap increases gridlock risk")

        # 3. Historical similarity reference
        zone = event.get("zone", "")
        event_type = event.get("event_type", "")
        
        # Look for historical matches (excluding current event)
        matches = [
            r for r in self.records 
            if r.get("zone") == zone 
            and r.get("event_type") == event_type 
            and r.get("id") != event.get("event_id")
        ]

        if len(matches) > 3:
            explanations.append(f"Matches historical pattern of {len(matches)} similar events in {zone}")
        elif len(matches) > 0:
            explanations.append(f"Correlates with {len(matches)} historical incidents at this zone location")
        else:
            explanations.append("First occurrence of this event type within this zone")

        # Return top 3 explanations
        return explanations[:3]

    def explain_city_state(self, events: list[dict], high_risk_count: int) -> list[str]:
        """
        Explain the overall consolidated city state.
        """
        explanations = []
        if high_risk_count > 500:
            explanations.append("High volume of active high-risk incidents, causing systemic city-wide bottlenecks.")
        else:
            explanations.append("City-wide traffic is operating within normal incident parameters.")

        # Identify peak stress zones
        zones_counts = {}
        for e in events:
            z = e.get("zone", "Unknown")
            zones_counts[z] = zones_counts.get(z, 0) + 1

        top_zone = max(zones_counts, key=zones_counts.get) if zones_counts else "Unknown"
        explanations.append(f"Congestion stress is heavily concentrated in the '{top_zone}' zone.")
        
        # Check for peak hours
        evening_events = sum(1 for e in events if e.get("time_of_day") == "EVENING_PEAK")
        if evening_events > len(events) * 0.25:
            explanations.append("Significant volume of incidents coincide with Evening Peak commute hours.")
            
        return explanations
