from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
import json

from services.dataIngestionService import DataIngestionService
from services.spatialEngine import (
    compute_hotspot_zones,
    compute_high_density_intersections,
    compute_corridor_stress,
)
from services.temporalEngine import (
    compute_peak_incident_hours,
    compute_active_resolved_ratio,
    compute_recurring_time_windows,
    compute_average_duration_by_type,
)
from services.riskScoringEngine import score_events, _compute_junction_criticality
from services.eventDetectionEngine import build_events, validate_events
from services.simulationEngine import SimulationEngine
from services.explanationEngine import ExplanationEngine
from services.cityIntelligenceService import build_city_intelligence

app = FastAPI(title="CityPulse AI Urban Decision Intelligence OS")

# Setup CORS to allow backend/frontend telemetry connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "../backend/data/astram_dataset.csv")
FRONTEND_DATA_DIR = os.path.join(BASE_DIR, "../frontend/src/data")
EVENTS_FILE = os.path.join(FRONTEND_DATA_DIR, "generatedEvents.json")
INTELLIGENCE_FILE = os.path.join(FRONTEND_DATA_DIR, "cityIntelligence.json")

# ── Load Ingestion and Engines ───────────────────────────────────────────────
ingestion_service = DataIngestionService(DATASET_PATH)
try:
    records = ingestion_service.get_cached_records()
except Exception as e:
    records = []
    print(f"Error loading records on startup: {e}")

# ── API Models ───────────────────────────────────────────────────────────────
class SimulationRequest(BaseModel):
    scenario_type: str  # e.g., "ROAD_CLOSURE", "EVENT_DELAY", "REROUTING", "REDISTRIBUTION"
    target_corridor: str
    redirect_corridor: Optional[str] = None
    delay_minutes: Optional[int] = None
    alternate_routes: Optional[List[str]] = None
    shift_percent: Optional[float] = None

# ── Routes ───────────────────────────────────────────────────────────────────
@app.get("/ml/health")
def health_check():
    return "ML Service Running"

@app.get("/ml/decision/intelligence")
def get_decision_intelligence():
    """
    Unified Endpoint returning predicted events, risk zones, simulation results,
    recommended actions, and the explanation layer.
    """
    try:
        # Check if pre-generated files exist. If so, serve them for speed.
        if os.path.exists(EVENTS_FILE) and os.path.exists(INTELLIGENCE_FILE):
            with open(EVENTS_FILE, "r", encoding="utf-8") as f:
                events = json.load(f)
            with open(INTELLIGENCE_FILE, "r", encoding="utf-8") as f:
                intel = json.load(f)
        else:
            # Fallback to computing on-the-fly
            local_records = ingestion_service.get_cached_records()
            if not local_records:
                raise HTTPException(status_code=500, detail="ASTRAM Dataset not available.")
            
            # Run pipeline dynamically
            hotspots = compute_hotspot_zones(local_records)
            intersections = compute_high_density_intersections(local_records)
            corridor_stress = compute_corridor_stress(local_records)
            junction_crit_map = _compute_junction_criticality(local_records)
            peak_hours = compute_peak_incident_hours(local_records)
            active_resolved = compute_active_resolved_ratio(local_records)
            recurring_windows = compute_recurring_time_windows(local_records)
            avg_duration = compute_average_duration_by_type(local_records)

            scored = score_events(local_records)
            raw_events = build_events(scored)
            events, _ = validate_events(raw_events)

            # Explanations
            explainer = ExplanationEngine(local_records)
            for ev in events:
                ev["explanation"] = explainer.explain_event(ev)

            # Simulations
            simulator = SimulationEngine(local_records)
            sims = [
                simulator.simulate_road_closure("MG Road", "Residency Road"),
                simulator.simulate_road_closure("Outer Ring Road", "Sarjapur Road"),
            ]
            city_exps = explainer.explain_city_state(events, sum(1 for e in events if e.get("severity") == "HIGH"))

            intel = build_city_intelligence(
                events=events,
                hotspot_zones=hotspots,
                high_density_intersections=intersections,
                corridor_stress=corridor_stress,
                peak_hours=peak_hours,
                active_resolved_ratio=active_resolved,
                recurring_windows=recurring_windows,
                avg_duration_by_type=avg_duration,
                simulation_results=sims,
                explanation_layer=city_exps
            )

        # Pull recommended actions from pre-computed or dynamic simulation recommendations
        recommendations = []
        for sim in intel.get("simulationResults", []):
            recommendations.extend(sim.get("recommendation", []))
        
        # Deduplicate recommendations
        recommendations = list(dict.fromkeys(recommendations))

        # Format output exactly as requested
        return {
            "predicted_events": events,
            "risk_zones": intel.get("riskZones", []),
            "simulation_results": intel.get("simulationResults", []),
            "recommended_actions": recommendations,
            "explanation_layer": intel.get("explanationLayer", [])
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate decision intelligence: {str(e)}")

@app.post("/ml/decision/simulate")
def run_whatif_simulation(req: SimulationRequest):
    """
    Dynamic Simulation Engine Endpoint.
    Accepts scenario configurations and executes what-if traffic redistribution models.
    """
    try:
        local_records = ingestion_service.get_cached_records()
        if not local_records:
            raise HTTPException(status_code=500, detail="ASTRAM Dataset not available.")

        simulator = SimulationEngine(local_records)

        if req.scenario_type.upper() == "ROAD_CLOSURE":
            if not req.redirect_corridor:
                raise HTTPException(status_code=400, detail="redirect_corridor parameter is required for ROAD_CLOSURE simulation.")
            result = simulator.simulate_road_closure(req.target_corridor, req.redirect_corridor)
        
        elif req.scenario_type.upper() == "EVENT_DELAY":
            if req.delay_minutes is None:
                raise HTTPException(status_code=400, detail="delay_minutes parameter is required for EVENT_DELAY simulation.")
            # target_corridor acts as the event_id in this schema context
            result = simulator.simulate_event_delay(req.target_corridor, req.delay_minutes)
            
        elif req.scenario_type.upper() == "REROUTING":
            if not req.alternate_routes:
                raise HTTPException(status_code=400, detail="alternate_routes list is required for REROUTING simulation.")
            result = simulator.simulate_rerouting_impact(req.target_corridor, req.alternate_routes)
            
        elif req.scenario_type.upper() == "REDISTRIBUTION":
            if not req.alternate_routes or req.shift_percent is None:
                raise HTTPException(status_code=400, detail="alternate_routes and shift_percent are required for REDISTRIBUTION simulation.")
            result = simulator.simulate_traffic_redistribution(req.target_corridor, req.alternate_routes, req.shift_percent)
            
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported scenario_type '{req.scenario_type}'.")

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation run failed: {str(e)}")
