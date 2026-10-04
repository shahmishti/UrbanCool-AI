import os
import json
import numpy as np
import pandas as pd
import joblib
from typing import Dict, Any, List

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "processed", "mumbai_ml_features.csv")
MODEL_PATH = os.path.join(BASE_DIR, "ml", "models", "best_lst_model.joblib")
METADATA_PATH = os.path.join(BASE_DIR, "ml", "models", "model_metadata.json")

FEATURE_LABELS = {
    "NDVI": "Vegetation Cover Index (NDVI)",
    "NDBI": "Built-Up Surface Index (NDBI)",
    "NDWI": "Water Index (NDWI)",
    "MNDWI": "Modified Water Index (MNDWI)",
    "elevation": "Surface Elevation (m)",
    "slope": "Terrain Slope (°)",
    "built_fraction": "Human Settlement Built Fraction (%)"
}

SCENARIO_DISCLAIMER = (
    "This simulation represents a conditional model scenario based on assumed feature changes for Land Surface Temperature (LST). "
    "It does not represent a learned causal relationship or guaranteed real-world temperature reduction. "
    "Satellite LST measures radiometric surface skin temperature, not human air temperature, and baseline metrics reflect the 2023–2024 satellite composite analysis window."
)

class LSTScenarioSimulator:
    def __init__(self):
        self.df = None
        self.model = None
        self.feature_names = []
        self._is_initialized = False

    def initialize(self):
        if self._is_initialized:
            return

        if not os.path.exists(DATA_PATH):
            raise FileNotFoundError(f"Dataset CSV not found at {DATA_PATH}")
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(f"Trained model not found at {MODEL_PATH}")

        self.df = pd.read_csv(DATA_PATH)

        if os.path.exists(METADATA_PATH):
            with open(METADATA_PATH, "r") as f:
                meta = json.load(f)
                self.feature_names = meta.get("features", ["NDVI", "NDBI", "NDWI", "MNDWI", "elevation", "slope", "built_fraction"])
        else:
            self.feature_names = ["NDVI", "NDBI", "NDWI", "MNDWI", "elevation", "slope", "built_fraction"]

        self.model = joblib.load(MODEL_PATH)
        self._is_initialized = True

    def simulate_scenario(self, cell_id: str, intervention_type: str, intensity_pct: float) -> Dict[str, Any]:
        self.initialize()

        match = self.df[self.df['cell_id'] == cell_id]
        if match.empty and cell_id.startswith("hotspot-"):
            try:
                num = int(cell_id.split("-")[1])
                match = self.df[self.df['cell_id'] == f"cell-{num:03d}"]
                if match.empty and 1 <= num <= len(self.df):
                    match = self.df.iloc[[num - 1]]
            except Exception:
                pass

        if match.empty:
            try:
                idx = int(cell_id)
                match = self.df.iloc[[idx]]
            except (ValueError, IndexError):
                raise ValueError(f"Cell ID '{cell_id}' not found in dataset.")

        row_data = match.iloc[0]
        observed_lst = float(row_data['LST_C'])
        lat = float(row_data['latitude'])
        lon = float(row_data['longitude'])

        # Baseline Feature Array
        x_baseline = np.array([[float(row_data[f]) for f in self.feature_names]])
        baseline_pred_lst = float(self.model.predict(x_baseline)[0])

        # Validate intensity
        intensity_pct = max(0.0, min(100.0, float(intensity_pct)))

        # Define modified features dictionary
        modified_dict = {}
        for f in self.feature_names:
            modified_dict[f] = {
                "label": FEATURE_LABELS.get(f, f),
                "baseline_value": float(row_data[f]),
                "scenario_value": float(row_data[f]),
                "delta": 0.0,
                "unit": "%" if f == "built_fraction" else ("m" if f == "elevation" else ("°" if f == "slope" else "index"))
            }

        methodology = "Conditional Model Scenario (Assumed Feature Substitution)"
        scenario_pred_lst = baseline_pred_lst
        explanation = ""
        is_quantitative_enabled = True

        if intervention_type == "urban_greening":
            orig_ndvi = float(row_data['NDVI'])
            orig_ndbi = float(row_data['NDBI'])
            orig_bf = float(row_data['built_fraction'])

            new_ndvi = min(0.85, orig_ndvi + (0.006 * intensity_pct))
            new_ndbi = max(-0.50, orig_ndbi - (0.003 * intensity_pct))
            new_bf = max(0.0, orig_bf - (0.15 * intensity_pct))

            modified_dict['NDVI']['scenario_value'] = round(new_ndvi, 4)
            modified_dict['NDVI']['delta'] = round(new_ndvi - orig_ndvi, 4)

            modified_dict['NDBI']['scenario_value'] = round(new_ndbi, 4)
            modified_dict['NDBI']['delta'] = round(new_ndbi - orig_ndbi, 4)

            modified_dict['built_fraction']['scenario_value'] = round(new_bf, 2)
            modified_dict['built_fraction']['delta'] = round(new_bf - orig_bf, 2)

            explanation = (
                f"Conditional model scenario based on assumed feature changes: Assumed a hypothetical {intensity_pct:.0f}% increase in tree canopy. "
                f"NDVI is assumed to change from {orig_ndvi:.3f} to {new_ndvi:.3f}, while built-up indicators decrease. "
                f"Delta LST represents model-estimated LST under assumed scenario feature values, not a proven causal prediction."
            )

        elif intervention_type == "green_roofs":
            orig_ndvi = float(row_data['NDVI'])
            orig_bf = float(row_data['built_fraction'])

            new_ndvi = min(0.85, orig_ndvi + (0.004 * intensity_pct))
            new_bf = max(0.0, orig_bf * (1.0 - 0.005 * intensity_pct))

            modified_dict['NDVI']['scenario_value'] = round(new_ndvi, 4)
            modified_dict['NDVI']['delta'] = round(new_ndvi - orig_ndvi, 4)

            modified_dict['built_fraction']['scenario_value'] = round(new_bf, 2)
            modified_dict['built_fraction']['delta'] = round(new_bf - orig_bf, 2)

            explanation = (
                f"Conditional model scenario based on assumed feature changes: Assumed converting {intensity_pct:.0f}% of eligible roof area to green roofs. "
                f"NDVI is assumed to change from {orig_ndvi:.3f} to {new_ndvi:.3f}. "
                f"Delta LST represents model-estimated LST under assumed scenario feature values, not a proven causal prediction."
            )

        elif intervention_type == "blue_green_infrastructure":
            orig_mndwi = float(row_data['MNDWI'])
            orig_ndwi = float(row_data['NDWI'])
            orig_ndvi = float(row_data['NDVI'])

            new_mndwi = min(0.10, orig_mndwi + (0.005 * intensity_pct))
            new_ndwi = min(0.10, orig_ndwi + (0.005 * intensity_pct))
            new_ndvi = min(0.85, orig_ndvi + (0.003 * intensity_pct))

            modified_dict['MNDWI']['scenario_value'] = round(new_mndwi, 4)
            modified_dict['MNDWI']['delta'] = round(new_mndwi - orig_mndwi, 4)

            modified_dict['NDWI']['scenario_value'] = round(new_ndwi, 4)
            modified_dict['NDWI']['delta'] = round(new_ndwi - orig_ndwi, 4)

            modified_dict['NDVI']['scenario_value'] = round(new_ndvi, 4)
            modified_dict['NDVI']['delta'] = round(new_ndvi - orig_ndvi, 4)

            explanation = (
                f"Conditional model scenario based on assumed feature changes: Assumed adding {intensity_pct:.0f}% moisture-retention wetlands / permeable infrastructure. "
                f"Water indices (MNDWI, NDWI) are assumed to increase. "
                f"Delta LST represents model-estimated LST under assumed scenario feature values, not a proven causal prediction."
            )

        elif intervention_type == "cool_roofs":
            methodology = "Conceptual / Literature-Informed (Quantitative ML Estimate Disabled)"
            is_quantitative_enabled = False
            scenario_pred_lst = baseline_pred_lst
            explanation = (
                f"Conceptual / literature-informed intervention — quantitative estimate not enabled in current MVP. "
                f"Cool roof albedo modifications (solar reflectance) are not directly represented as independent features in the 7-feature XGBoost model (which relies on satellite spectral indices NDVI, NDBI, NDWI, etc.). "
                f"To prevent fabricated estimates, quantitative delta LST calculation is disabled for this intervention type."
            )

        else:
            raise ValueError(f"Unsupported intervention type '{intervention_type}'. "
                             f"Supported types: urban_greening, green_roofs, cool_roofs, blue_green_infrastructure")

        # For ML-supported interventions, run XGBoost prediction on modified features
        if is_quantitative_enabled:
            x_scenario = np.array([[modified_dict[f]['scenario_value'] for f in self.feature_names]])
            scenario_pred_lst = float(self.model.predict(x_scenario)[0])
            delta_lst = round(float(scenario_pred_lst - baseline_pred_lst), 2)
            scenario_pred_lst_res = round(scenario_pred_lst, 2)
        else:
            delta_lst = None
            scenario_pred_lst_res = None

        return {
            "cell_id": str(row_data['cell_id']),
            "centroid": {"lat": lat, "lon": lon},
            "observed_lst_c": round(observed_lst, 2),
            "baseline_predicted_lst_c": round(baseline_pred_lst, 2),
            "scenario_predicted_lst_c": scenario_pred_lst_res,
            "delta_lst_c": delta_lst,
            "is_quantitative_enabled": is_quantitative_enabled,
            "intervention_type": intervention_type,
            "intensity_pct": round(intensity_pct, 1),
            "methodology": methodology,
            "plain_language_explanation": explanation,
            "modified_features": modified_dict,
            "disclaimer": SCENARIO_DISCLAIMER
        }


# Global singleton instance
_simulator_instance = None

def get_simulator() -> LSTScenarioSimulator:
    global _simulator_instance
    if _simulator_instance is None:
        _simulator_instance = LSTScenarioSimulator()
        _simulator_instance.initialize()
    return _simulator_instance


if __name__ == "__main__":
    sim = get_simulator()
    test_cell = sim.df.iloc[0]['cell_id']
    print(f"\n=== Testing Urban Greening Simulation for Cell '{test_cell}' ===")
    res_green = sim.simulate_scenario(test_cell, "urban_greening", 20.0)
    print(f"Baseline Pred: {res_green['baseline_predicted_lst_c']}°C | Scenario Pred: {res_green['scenario_predicted_lst_c']}°C | Delta: {res_green['delta_lst_c']}°C")
    print(f"Methodology: {res_green['methodology']}")
    print(f"Explanation: {res_green['plain_language_explanation']}")

    print(f"\n=== Testing Cool Roofs Simulation for Cell '{test_cell}' ===")
    res_cool = sim.simulate_scenario(test_cell, "cool_roofs", 30.0)
    print(f"Baseline Pred: {res_cool['baseline_predicted_lst_c']}°C | Scenario Pred: {res_cool['scenario_predicted_lst_c']}°C | Delta: {res_cool['delta_lst_c']}°C")
    print(f"Methodology: {res_cool['methodology']}")
    print(f"Explanation: {res_cool['plain_language_explanation']}")
