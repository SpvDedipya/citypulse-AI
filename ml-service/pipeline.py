"""
CityPulse AI — Phase 2
Master Pipeline Runner
Orchestrates the full ASTRAM → Intelligence pipeline and writes output JSON files.

SYSTEM FLOW:
  ASTRAM DATASET
    ↓ dataIngestionService  (load, clean, normalize)
    ↓ spatialEngine         (grid clustering, hotspots)
    ↓ temporalEngine        (peak hours, duration, ratios)
    ↓ riskScoringEngine     (multi-factor risk scoring)
    ↓ eventDetectionEngine  (structured event generation + validation)
    ↓ cityIntelligenceService (aggregation)
    ↓ aiInputPrep           (AI feature vectors)
    ↓ Write → generatedEvents.json + cityIntelligence.json
"""

import json
import os
import sys

# Add parent directory to path so imports work
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Prevent UnicodeEncodeError on Windows command prompt
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

from services.dataIngestionService import load_and_clean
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
from services.cityIntelligenceService import build_city_intelligence
from services.simulationEngine import SimulationEngine
from services.explanationEngine import ExplanationEngine
from utils.aiInputPrep import prepare_batch_ai_inputs
from utils.fallbackData import get_fallback_events, get_fallback_intelligence

# ── Output paths ────────────────────────────────────────────────────────────
DATASET_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "../backend/data/astram_dataset.csv"
)
OUTPUT_DIR = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "../frontend/src/data"
)
EVENTS_OUTPUT = os.path.join(OUTPUT_DIR, "generatedEvents.json")
INTELLIGENCE_OUTPUT = os.path.join(OUTPUT_DIR, "cityIntelligence.json")


def run_pipeline():
    print("=" * 60)
    print("🌆 CityPulse AI — Phase 3 Pipeline Starting")
    print("=" * 60)

    # ── Step 1: Data Ingestion ───────────────────────────────────────────────
    print("\n[1/8] Loading and cleaning ASTRAM dataset...")
    try:
        raw_records = load_and_clean(DATASET_PATH)
        print(f"      ✔ Loaded {len(raw_records)} clean records.")
        use_fallback = False
    except Exception as e:
        print(f"      ✘ Dataset load failed: {e}")
        print("      ⚠ Activating fallback (debug mode only).")
        use_fallback = True

    if use_fallback:
        events_output = get_fallback_events()
        intelligence_output = get_fallback_intelligence()
    else:
        # ── Step 2: Spatial Intelligence ────────────────────────────────────────
        print("\n[2/8] Running spatial clustering engine...")
        hotspot_zones = compute_hotspot_zones(raw_records)
        high_density_intersections = compute_high_density_intersections(raw_records)
        corridor_stress = compute_corridor_stress(raw_records)
        junction_crit_map = _compute_junction_criticality(raw_records)
        print(f"      ✔ Hotspot zones: {len(hotspot_zones)}")
        print(f"      ✔ High-density intersections: {len(high_density_intersections)}")
        print(f"      ✔ Corridor stress points: {len(corridor_stress)}")

        # ── Step 3: Temporal Intelligence ───────────────────────────────────────
        print("\n[3/8] Running temporal analysis engine...")
        peak_hours = compute_peak_incident_hours(raw_records)
        active_resolved = compute_active_resolved_ratio(raw_records)
        recurring_windows = compute_recurring_time_windows(raw_records)
        avg_duration = compute_average_duration_by_type(raw_records)
        print(f"      ✔ Peak hour: {peak_hours[0]['label']} ({peak_hours[0]['incident_count']} incidents)")
        print(f"      ✔ Status breakdown: { {k: v['count'] for k, v in active_resolved['breakdown'].items()} }")

        # ── Step 4: Risk Scoring ─────────────────────────────────────────────────
        print("\n[4/8] Computing risk scores...")
        scored_records = score_events(raw_records)
        high_risk = sum(1 for r in scored_records if r["severity"] == "HIGH")
        med_risk = sum(1 for r in scored_records if r["severity"] == "MEDIUM")
        print(f"      ✔ HIGH: {high_risk}  MEDIUM: {med_risk}  LOW: {len(scored_records)-high_risk-med_risk}")

        # ── Step 5: Event Detection ──────────────────────────────────────────────
        print("\n[5/8] Building structured events...")
        structured_events = build_events(scored_records)
        valid_events, warnings = validate_events(structured_events)
        print(f"      ✔ {len(valid_events)} events structured. {len(warnings)} validation warnings.")

        # ── Step 6: AI Input Preparation ────────────────────────────────────────
        print("\n[6/8] Preparing AI input feature vectors...")
        ai_inputs = prepare_batch_ai_inputs(valid_events, junction_crit_map)
        # Attach AI features back to events
        ai_input_by_id = {a["event_id"]: a for a in ai_inputs}
        for ev in valid_events:
            ev["ai_features"] = ai_input_by_id.get(ev["event_id"], {}).get("features", {})
            ev["ai_composite_score"] = ai_input_by_id.get(ev["event_id"], {}).get("ai_composite_score", 0.0)
        print(f"      ✔ AI features computed for {len(ai_inputs)} events.")

        # ── Step 7: Explainability & Simulation Engines ──────────────────────────
        print("\n[7/8] Running explanation and simulation engines...")
        explainer = ExplanationEngine(raw_records)
        for ev in valid_events:
            ev["explanation"] = explainer.explain_event(ev)
        print("      ✔ Individual event explanations generated.")

        simulator = SimulationEngine(raw_records)
        sim_scenarios = [
            simulator.simulate_road_closure("MG Road", "Residency Road"),
            simulator.simulate_road_closure("Outer Ring Road", "Sarjapur Road"),
            simulator.simulate_road_closure("Richmond Road", "Brigade Road"),
            simulator.simulate_rerouting_impact("Outer Ring Road", ["Sarjapur Road", "Old Airport Road"]),
            simulator.simulate_traffic_redistribution("MG Road", ["Residency Road", "Brigade Road"], 30.0)
        ]
        print(f"      ✔ {len(sim_scenarios)} what-if simulation scenarios pre-calculated.")

        city_explanations = explainer.explain_city_state(valid_events, high_risk)

        # ── Step 8: City Intelligence Aggregation ───────────────────────────────
        print("\n[8/8] Aggregating city intelligence layer...")
        intelligence_output = build_city_intelligence(
            events=valid_events,
            hotspot_zones=hotspot_zones,
            high_density_intersections=high_density_intersections,
            corridor_stress=corridor_stress,
            peak_hours=peak_hours,
            active_resolved_ratio=active_resolved,
            recurring_windows=recurring_windows,
            avg_duration_by_type=avg_duration,
            simulation_results=sim_scenarios,
            explanation_layer=city_explanations
        )
        events_output = valid_events
        print(f"      ✔ City intelligence built.")

    # ── Write Output Files ───────────────────────────────────────────────────
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"\n📤 Writing output files to: {OUTPUT_DIR}")

    with open(EVENTS_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(events_output, f, indent=2, ensure_ascii=False)
    print(f"   ✔ generatedEvents.json — {len(events_output)} events")

    with open(INTELLIGENCE_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(intelligence_output, f, indent=2, ensure_ascii=False)
    print(f"   ✔ cityIntelligence.json — aggregated city state")

    print("\n" + "=" * 60)
    print("✅ CityPulse AI Phase 3 Pipeline Complete!")
    print("=" * 60)


if __name__ == "__main__":
    run_pipeline()
