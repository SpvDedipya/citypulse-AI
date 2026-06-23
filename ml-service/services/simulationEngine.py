"""
CityPulse AI — Phase 3
Simulation Engine
Simulates what-if traffic scenarios (closures, delays, rerouting) using ASTRAM data profiles.
"""

class SimulationEngine:
    def __init__(self, records: list[dict]):
        self.records = records

    def simulate_road_closure(self, closed_corridor: str, redirect_corridor: str) -> dict:
        """
        Simulate closing a corridor, shifting traffic to another corridor.
        """
        closed_incidents = [r for r in self.records if r.get("corridor") == closed_corridor]
        redirect_incidents = [r for r in self.records if r.get("corridor") == redirect_corridor]

        # Calculate baseline city-wide or local congestion
        total_incidents = len(self.records)
        avg_risk = sum(r.get("risk_score", 0.3) for r in self.records) / max(total_incidents, 1)
        impact_before = round(min(max(avg_risk * 1.5, 0.3), 0.95), 2)

        # Closure spikes congestion
        severity_factor = 1.0 + (len(closed_incidents) * 0.05) + (0.3 if closed_incidents else 0.1)
        impact_after_no_mitigation = round(min(impact_before * severity_factor, 0.98), 2)

        # Alternative route capacity calculation
        redirect_load = len(redirect_incidents)
        capacity_buffer = max(0.05, 0.30 - (redirect_load * 0.02)) # Less improvement if redirect route is loaded
        impact_after = round(max(0.1, impact_after_no_mitigation * (1.0 - capacity_buffer)), 2)

        improvement_pct = int(round(((impact_after_no_mitigation - impact_after) / max(impact_after_no_mitigation, 0.01)) * 100))

        return {
            "scenario": f"ROAD_CLOSURE_{closed_corridor.upper().replace(' ', '_')}",
            "impact_before": { "avg_congestion": round(impact_after_no_mitigation, 2) },
            "impact_after": { "avg_congestion": round(impact_after, 2) },
            "improvement": { "reduction_percent": max(0, improvement_pct) },
            "recommendation": [
                f"Redirect traffic from {closed_corridor} via {redirect_corridor}",
                "Increase signal timing by 20% on Alternative intersections",
                "Restrict commercial heavy vehicles along the redirect route during peaks"
            ]
        }

    def simulate_event_delay(self, event_id: str, delay_minutes: int) -> dict:
        """
        Simulate downstream congestion impact if an incident is delayed in resolution.
        """
        target_evt = None
        for r in self.records:
            if r.get("id") == event_id or r.get("event_id") == event_id:
                target_evt = r
                break

        if not target_evt:
            # Fallback to general event
            corridor = "MG Road"
            risk = 0.5
        else:
            corridor = target_evt.get("corridor") or "Richmond Road"
            risk = target_evt.get("risk_score", 0.5)

        impact_before = round(risk, 2)
        # Delay multiplier (longer delay = higher spillover congestion)
        spillover_multiplier = 1.0 + (delay_minutes / 180.0) * 0.4
        impact_after_unmitigated = min(0.98, impact_before * spillover_multiplier)
        
        # Recommended quick clearance plan
        impact_after = round(max(0.1, impact_after_unmitigated * 0.75), 2)
        improvement_pct = int(round(((impact_after_unmitigated - impact_after) / max(impact_after_unmitigated, 0.01)) * 100))

        return {
            "scenario": f"DELAY_EVENT_{event_id.upper()}",
            "impact_before": { "avg_congestion": round(impact_after_unmitigated, 2) },
            "impact_after": { "avg_congestion": round(impact_after, 2) },
            "improvement": { "reduction_percent": max(0, improvement_pct) },
            "recommendation": [
                f"Deploy towing unit to clear blockages on {corridor} immediately",
                f"Implement temporary lane redirection for {delay_minutes} minutes",
                "Push real-time navigation alerts to Flipkart delivery fleet"
            ]
        }

    def simulate_rerouting_impact(self, congested_corridor: str, alternate_routes: list[str]) -> dict:
        """
        Simulate impact of diverting vehicles from a congested corridor to alternative routes.
        """
        corridor_events = [r for r in self.records if r.get("corridor") == congested_corridor]
        base_stress = sum(r.get("risk_score", 0.4) for r in corridor_events) / max(len(corridor_events), 1) if corridor_events else 0.4
        
        impact_before = round(min(0.95, base_stress * 1.3), 2)
        
        # Improvement scales with number of alternative routes available
        routes_count = len(alternate_routes)
        mitigation_factor = min(0.45, 0.15 * routes_count)
        impact_after = round(max(0.1, impact_before * (1.0 - mitigation_factor)), 2)
        
        improvement_pct = int(round(((impact_before - impact_after) / max(impact_before, 0.01)) * 100))
        
        route_list_str = ", ".join(alternate_routes)
        return {
            "scenario": f"REROUTING_{congested_corridor.upper().replace(' ', '_')}",
            "impact_before": { "avg_congestion": round(impact_before, 2) },
            "impact_after": { "avg_congestion": round(impact_after, 2) },
            "improvement": { "reduction_percent": max(0, improvement_pct) },
            "recommendation": [
                f"Divert 30% of traffic from {congested_corridor} to alternate channels: {route_list_str}",
                "Enable digital VMS boards displaying travel times for alternative routes",
                "Deploy traffic wardens to assist with manual signaling at merger junctions"
            ]
        }

    def simulate_traffic_redistribution(self, source_corridor: str, target_corridors: list[str], shift_percent: float) -> dict:
        """
        Simulate shifting a specific % of traffic from a source corridor to target routes.
        """
        source_events = [r for r in self.records if r.get("corridor") == source_corridor]
        source_stress = sum(r.get("risk_score", 0.4) for r in source_events) / max(len(source_events), 1) if source_events else 0.5
        
        impact_before = round(source_stress, 2)
        # Shifting traffic reduces source stress but increases targets
        source_reduction = (shift_percent / 100.0) * 0.5
        impact_after = round(max(0.1, impact_before * (1.0 - source_reduction)), 2)
        
        improvement_pct = int(round(((impact_before - impact_after) / max(impact_before, 0.01)) * 100))
        
        targets_str = ", ".join(target_corridors)
        return {
            "scenario": f"REDISTRIBUTION_{source_corridor.upper().replace(' ', '_')}",
            "impact_before": { "avg_congestion": round(impact_before, 2) },
            "impact_after": { "avg_congestion": round(impact_after, 2) },
            "improvement": { "reduction_percent": max(0, improvement_pct) },
            "recommendation": [
                f"Divert {shift_percent}% of flow from {source_corridor} onto {targets_str}",
                "Configure adaptive traffic signal control coordination along all target corridors",
                "Broadcast advisory notice via citizen safety app channels"
            ]
        }
