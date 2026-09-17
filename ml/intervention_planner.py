import os
import sys
import json
import numpy as np
import pandas as pd
from typing import Dict, Any, List

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.shap_explainer import get_explainer
from ml.scenario_simulator import get_simulator

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "processed", "mumbai_ml_features.csv")

PRIORITY_DISCLAIMER = (
    "Planning Priority Score based on surface heat severity, vegetation deficit, and built-surface exposure across Mumbai hotspots. "
    "It does NOT currently include population vulnerability, cost, health risk, socioeconomic demographics, or engineering implementation feasibility."
)

class InterventionPlanner:
    def __init__(self):
        self.df = None
        self.explainer = None
        self.simulator = None
        self._is_initialized = False

    def initialize(self):
        if self._is_initialized:
            return
        if not os.path.exists(DATA_PATH):
            raise FileNotFoundError(f"Dataset CSV not found at {DATA_PATH}")

        self.df = pd.read_csv(DATA_PATH)
        self.explainer = get_explainer()
        self.simulator = get_simulator()
        self._is_initialized = True

    def get_ranked_planning_candidates(self, top_n: int = 50) -> Dict[str, Any]:
        self.initialize()

        df = self.df.copy()

        # Compute normalized sub-scores for priority formula relative to 278 land cell baseline bounds
        min_lst, max_lst = float(df['LST_C'].min()), float(df['LST_C'].max())
        min_ndvi, max_ndvi = float(df['NDVI'].min()), float(df['NDVI'].max())
        min_bf, max_bf = float(df['built_fraction'].min()), float(df['built_fraction'].max())

        # 1. Heat Severity Sub-score (0-100)
        df['s_heat'] = 100.0 * (df['LST_C'] - min_lst) / (max_lst - min_lst)

        # 2. Vegetation Deficit Sub-score (0-100) - Inverse of NDVI
        df['s_veg_deficit'] = 100.0 * (max_ndvi - df['NDVI']) / (max_ndvi - min_ndvi)

        # 3. Built-Up Exposure Sub-score (0-100)
        df['s_built'] = 100.0 * (df['built_fraction'] - min_bf) / (max_bf - min_bf)

        # 4. Overall Planning Priority Score = 0.50 * s_heat + 0.30 * s_veg_deficit + 0.20 * s_built
        df['priority_score'] = (0.50 * df['s_heat']) + (0.30 * df['s_veg_deficit']) + (0.20 * df['s_built'])

        # Filter strictly to detected LST hotspots (LST_C >= P75 threshold)
        p75_lst_threshold = float(df['LST_C'].quantile(0.75))
        df_hotspots = df[df['LST_C'] >= p75_lst_threshold].copy()

        # Sort hotspot candidates by priority score descending
        df_sorted = df_hotspots.sort_values(by='priority_score', ascending=False).reset_index(drop=True)

        if top_n > 0:
            df_sorted = df_sorted.head(top_n)

        median_ndvi = float(self.df['NDVI'].median())
        median_bf = float(self.df['built_fraction'].median())
        median_mndwi = float(self.df['MNDWI'].median())
        median_ndbi = float(self.df['NDBI'].median())

        candidates = []

        for idx, row in df_sorted.iterrows():
            cell_id = str(row['cell_id'])
            lst_c = float(row['LST_C'])
            p_score = round(float(row['priority_score']), 1)
            lat = float(row['latitude'])
            lon = float(row['longitude'])
            ndvi_val = float(row['NDVI'])
            ndbi_val = float(row['NDBI'])
            bf_val = float(row['built_fraction'])
            mndwi_val = float(row['MNDWI'])

            if p_score >= 75.0:
                p_category = "High Planning Priority"
            elif p_score >= 50.0:
                p_category = "Moderate Planning Priority"
            else:
                p_category = "Standard Planning Priority"

            # Get cell SHAP drivers
            try:
                cell_shap = self.explainer.explain_cell(cell_id)
                top_drivers = [c['label'] for c in cell_shap['top_contributors']]
            except Exception:
                top_drivers = ["Vegetation Cover Index (NDVI)", "Built-Up Surface Index (NDBI)"]

            # Match interventions based on transparent feature rules
            matched_interventions = []

            # 1. Urban Greening (if NDVI <= median)
            if ndvi_val <= median_ndvi:
                sim_res = self.simulator.simulate_scenario(cell_id, "urban_greening", 20.0)
                matched_interventions.append({
                    "intervention_type": "urban_greening",
                    "label": "Urban Greening (Tree Canopy Addition)",
                    "is_quantitative_supported": True,
                    "conditional_cooling_delta_lst_c": sim_res['delta_lst_c'],
                    "formatted_cooling": f"{sim_res['delta_lst_c']}°C (ML Model Estimate at 20% intensity)",
                    "reason": f"Low vegetation cover (NDVI: {ndvi_val:.3f}) indicates high opportunity for tree canopy addition. Urban greening is worth investigating under the current model scenario."
                })

            # 2. Green Roofs (if built_fraction >= median or NDBI >= median)
            if bf_val >= median_bf or ndbi_val >= median_ndbi:
                sim_res = self.simulator.simulate_scenario(cell_id, "green_roofs", 20.0)
                matched_interventions.append({
                    "intervention_type": "green_roofs",
                    "label": "Green Roof Conversion",
                    "is_quantitative_supported": True,
                    "conditional_cooling_delta_lst_c": sim_res['delta_lst_c'],
                    "formatted_cooling": f"{sim_res['delta_lst_c']}°C (ML Model Estimate at 20% intensity)",
                    "reason": f"Relatively high built-up surface fraction ({bf_val:.1f}%) suggests potential for rooftop greening. Green roof conversion is worth investigating under the current model scenario."
                })

            # 3. Blue-Green Infrastructure (if MNDWI <= median)
            if mndwi_val <= median_mndwi:
                sim_res = self.simulator.simulate_scenario(cell_id, "blue_green_infrastructure", 20.0)
                matched_interventions.append({
                    "intervention_type": "blue_green_infrastructure",
                    "label": "Blue-Green Infrastructure (Wetlands)",
                    "is_quantitative_supported": True,
                    "conditional_cooling_delta_lst_c": sim_res['delta_lst_c'],
                    "formatted_cooling": f"{sim_res['delta_lst_c']}°C (ML Model Estimate at 20% intensity)",
                    "reason": f"Low surface moisture index (MNDWI: {mndwi_val:.3f}) indicates opportunity for permeable water retention. Blue-green infrastructure is worth investigating under the current model scenario."
                })

            # 4. Cool Roofs (Conceptual only for built-up cells)
            if bf_val >= median_bf:
                matched_interventions.append({
                    "intervention_type": "cool_roofs",
                    "label": "Cool / High-Albedo Roof Coatings",
                    "is_quantitative_supported": False,
                    "conditional_cooling_delta_lst_c": None,
                    "formatted_cooling": "Conceptual Only (Quantitative estimate not enabled in MVP)",
                    "reason": f"High built-up density ({bf_val:.1f}%) suggests potential for reflective cool roof coatings. Cool roofs are conceptually relevant for building rooftops, but quantitative delta LST estimation is disabled in this MVP."
                })

            # Plain-language planning summary
            primary_rec = matched_interventions[0]['label'] if matched_interventions else "Urban Greening"
            summary_text = (
                f"High surface-temperature hotspot ({lst_c:.1f}°C) with "
                f"{'low vegetation characteristics (NDVI: ' + str(round(ndvi_val, 3)) + ')' if ndvi_val <= median_ndvi else 'moderate vegetation'} and "
                f"built-up surface fraction of {bf_val:.1f}%. {primary_rec} is worth investigating under the current model scenario."
            )

            candidates.append({
                "rank": idx + 1,
                "cell_id": cell_id,
                "centroid": {"lat": lat, "lon": lon},
                "observed_lst_c": round(lst_c, 2),
                "planning_priority_score": p_score,
                "priority_category": p_category,
                "sub_scores": {
                    "heat_severity_subscore": round(float(row['s_heat']), 1),
                    "vegetation_deficit_subscore": round(float(row['s_veg_deficit']), 1),
                    "built_exposure_subscore": round(float(row['s_built']), 1)
                },
                "strongest_model_drivers": top_drivers,
                "recommended_interventions": matched_interventions,
                "plain_language_summary": summary_text
            })

        return {
            "title": "Mumbai Urban Heat Intervention Planning Priorities",
            "total_land_cells_analyzed": len(self.df),
            "total_hotspots_detected": len(df_hotspots),
            "top_candidates_count": len(candidates),
            "p75_lst_threshold": round(p75_lst_threshold, 2),
            "scoring_formula": "Planning Priority Score = 0.50 * Heat_Severity_Score + 0.30 * Vegetation_Deficit_Score + 0.20 * Built_Exposure_Score",
            "score_description": "Planning Priority Score based on surface heat severity, vegetation deficit, and built-surface exposure.",
            "planning_candidates": candidates,
            "disclaimer": PRIORITY_DISCLAIMER
        }


# Global singleton instance
_planner_instance = None

def get_planner() -> InterventionPlanner:
    global _planner_instance
    if _planner_instance is None:
        _planner_instance = InterventionPlanner()
        _planner_instance.initialize()
    return _planner_instance


if __name__ == "__main__":
    planner = get_planner()
    res = planner.get_ranked_planning_candidates(top_n=5)
    print("\n=== TOP 5 MUMBAI INTERVENTION PLANNING CANDIDATES ===")
    print("Scoring Formula:", res['scoring_formula'])
    for c in res['planning_candidates']:
        print(f"\nRank {c['rank']}: {c['cell_id']} | Priority Score: {c['planning_priority_score']} / 100 ({c['priority_category']})")
        print(f"  Observed LST: {c['observed_lst_c']}°C | Drivers: {', '.join(c['strongest_model_drivers'][:2])}")
        print(f"  Summary: {c['plain_language_summary']}")
        print(f"  Top Suggestion: {c['recommended_interventions'][0]['label']} ({c['recommended_interventions'][0]['formatted_cooling']})")
