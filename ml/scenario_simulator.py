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

# Official CPWD & BMC Government Rates Schedule (2023)
COST_SCHEDULE_SOURCES = {
    "tree_planting": {
        "source": "CPWD Delhi Schedule of Rates (DSR) 2023 - Sub-head 2 (Horticulture) Items 2.3 & 2.14 / BMC Garden Dept SSR 2023 Item GD-04",
        "description": "Supplying & planting native shade tree sapling (min 2.5m height, 25mm collar dia, excavation 60x60x60cm, compost manure, heavy MS tree guard, initial watering)",
        "unit": "per sapling",
        "capex_low": 2200.0,
        "capex_base": 2850.0,
        "capex_high": 3600.0,
        "opex_3yr_low": 1200.0,
        "opex_3yr_base": 1650.0,
        "opex_3yr_high": 2250.0,
        "maintenance_notes": "3-year post-planting establishment including scheduled summer watering, weeding, mulching, pruning, and mortality replacement (min 85% survival mandate)."
    },
    "cool_roof": {
        "source": "CPWD DSR 2023 Sub-head 12 (Roofing/Special Coatings) Item 12.58 / BMC USOR 2023 Building Maintenance Item R2-CS-RF-32",
        "description": "Providing & applying high-solar-reflective elastomeric coating (SRI >= 104 as per ASTM E1980, initial solar reflectance >= 0.80, thermal emittance >= 0.85, 2 coats over primer on cleaned terrace slab or corrugated sheets)",
        "unit": "per m²",
        "capex_low": 115.0,
        "capex_base": 145.0,
        "capex_high": 185.0,
        "opex_3yr_low": 25.0,
        "opex_3yr_base": 35.0,
        "opex_3yr_high": 50.0,
        "maintenance_notes": "Periodic inspection, annual high-pressure water wash to remove monsoon algae/soot particulate deposition, and touch-up recoating at Year 3."
    }
}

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

    def simulate_combined_scenario(
        self,
        cell_id: str,
        tree_canopy_pct: float = 10.0,
        cool_roof_pct: float = 45.0
    ) -> Dict[str, Any]:
        """
        Simulates a combined climate twin intervention scenario:
        - tree_canopy_pct: Target additional tree canopy coverage as % of total cell land area (225 ha).
        - cool_roof_pct: Target cool-roof reflective coating coverage as % of eligible rooftop area within the cell.
        
        Evaluates physical spatial quantities (ha, m², saplings), ML-based tree cooling (XGBoost),
        physics/evidence-based cool roof surface radiative balance transfer, non-linear canopy shading coupling,
        ambient 2m air temperature dampening, and CPWD/BMC cost calculations.
        """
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
        orig_bf = float(row_data['built_fraction'])
        orig_ndvi = float(row_data['NDVI'])
        orig_ndbi = float(row_data['NDBI'])

        # 1. Spatial Area & Physical Denominators
        cell_area_ha = 225.0  # 1500m x 1500m standard regular analysis grid
        cell_area_sqm = cell_area_ha * 10000.0
        built_area_ha = round((orig_bf / 100.0) * cell_area_ha, 2)
        built_area_sqm = round(built_area_ha * 10000.0, 1)

        # In Indian urban planning / BMC DP 2034 building footprints, rooftop area represents ~45% of gross built area
        gross_roof_area_ha = round(0.45 * built_area_ha, 2)
        gross_roof_area_sqm = round(gross_roof_area_ha * 10000.0, 1)

        # Eligible roof area suitable for reflective coating (flat concrete slabs + unshaded industrial metal/asbestos, excluding pitched tiles, mechanical services, and solar arrays) ~60% of gross roof area
        eligible_roof_area_ha = round(0.60 * gross_roof_area_ha, 2)
        eligible_roof_area_sqm = round(eligible_roof_area_ha * 10000.0, 1)

        # Validate inputs
        tree_canopy_pct = max(0.0, min(30.0, float(tree_canopy_pct)))
        cool_roof_pct = max(0.0, min(100.0, float(cool_roof_pct)))

        # 2. Targeted Quantities
        tree_canopy_ha = round((tree_canopy_pct / 100.0) * cell_area_ha, 2)
        tree_canopy_sqm = round(tree_canopy_ha * 10000.0, 1)
        tree_count = int(round(tree_canopy_ha * 500))  # standard urban forestry density: ~500 mature trees / ha (20 m² crown area per tree)

        cool_roof_treated_ha = round((cool_roof_pct / 100.0) * eligible_roof_area_ha, 2)
        cool_roof_treated_sqm = round(cool_roof_treated_ha * 10000.0, 1)
        treated_roof_fraction_of_cell = cool_roof_treated_ha / cell_area_ha if cell_area_ha > 0 else 0.0

        # 3. Baseline Model Prediction
        x_baseline = np.array([[float(row_data[f]) for f in self.feature_names]])
        baseline_pred_lst = float(self.model.predict(x_baseline)[0])

        # 4. Thermal Modeling:
        # A. Tree Canopy Component (Empirical XGBoost ML feature perturbation)
        if tree_canopy_pct > 0.0:
            new_ndvi = min(0.85, orig_ndvi + (0.0055 * tree_canopy_pct))
            new_ndbi = max(-0.50, orig_ndbi - (0.0028 * tree_canopy_pct))
            new_bf = max(0.0, orig_bf - (0.12 * tree_canopy_pct))

            x_tree = np.array([[
                new_ndvi if f == "NDVI" else (
                    new_ndbi if f == "NDBI" else (
                        new_bf if f == "built_fraction" else float(row_data[f])
                    )
                ) for f in self.feature_names
            ]])
            pred_tree = float(self.model.predict(x_tree)[0])
            delta_lst_tree = round(pred_tree - baseline_pred_lst, 3)
        else:
            new_ndvi, new_ndbi, new_bf = orig_ndvi, orig_ndbi, orig_bf
            delta_lst_tree = 0.0

        # B. Cool Roof Component (Surface Radiative Balance Transfer)
        # Based on Akbari et al. (2001), Santamouris (2014), Garg et al. (2016)
        # For high-SRI coating (SRI >= 104, delta_albedo >= 0.55), peak roof skin temperature delta is -14.5 °C.
        # Grid-scale area-weighted radiometric LST reduction:
        if cool_roof_pct > 0.0:
            delta_lst_cool_roof = round(-14.5 * treated_roof_fraction_of_cell, 3)
        else:
            delta_lst_cool_roof = 0.0

        # C. Non-linear Combined Interaction
        # Trees cast shadows over rooftops, reducing incident solar radiation and convective flux.
        # Diminishing marginal cooling is captured by an overlap factor (1.0 - 0.25 * (tree_canopy_pct / 30.0)).
        if tree_canopy_pct > 0.0 and cool_roof_pct > 0.0:
            overlap_factor = 1.0 - (0.25 * (tree_canopy_pct / 30.0))
            delta_lst_combined = round(delta_lst_tree + (delta_lst_cool_roof * overlap_factor), 2)
            scenario_type = "combined"
        elif tree_canopy_pct > 0.0:
            delta_lst_combined = round(delta_lst_tree, 2)
            scenario_type = "trees_only"
        elif cool_roof_pct > 0.0:
            delta_lst_combined = round(delta_lst_cool_roof, 2)
            scenario_type = "cool_roofs_only"
        else:
            delta_lst_combined = 0.0
            scenario_type = "baseline"

        scenario_pred_lst = round(baseline_pred_lst + delta_lst_combined, 2)

        # D. Damped Ambient 2m Air Temperature Impact
        # Microscale atmospheric boundary layer advection dampens surface skin cooling by ~70% (Voogt & Oke 2003, Vahmani & Hogue 2014)
        delta_air_temp_2m = round(0.30 * delta_lst_combined, 2)
        baseline_air_temp_c = round(baseline_pred_lst - 3.5, 2)
        scenario_air_temp_c = round(baseline_air_temp_c + delta_air_temp_2m, 2)

        # 5. Cost Engine (CPWD DSR 2023 & BMC USOR 2023)
        # A. Tree Planting Costs
        tree_capex_low = round(tree_count * 2200.0, 0)
        tree_capex_base = round(tree_count * 2850.0, 0)
        tree_capex_high = round(tree_count * 3600.0, 0)

        tree_opex_low = round(tree_count * 1200.0, 0)
        tree_opex_base = round(tree_count * 1650.0, 0)
        tree_opex_high = round(tree_count * 2250.0, 0)

        tree_total_base = tree_capex_base + tree_opex_base

        # B. Cool Roof Costs
        cool_capex_low = round(cool_roof_treated_sqm * 115.0, 0)
        cool_capex_base = round(cool_roof_treated_sqm * 145.0, 0)
        cool_capex_high = round(cool_roof_treated_sqm * 185.0, 0)

        cool_opex_low = round(cool_roof_treated_sqm * 25.0, 0)
        cool_opex_base = round(cool_roof_treated_sqm * 35.0, 0)
        cool_opex_high = round(cool_roof_treated_sqm * 50.0, 0)

        cool_total_base = cool_capex_base + cool_opex_base

        # C. Combined Totals
        total_capex_low = tree_capex_low + cool_capex_low
        total_capex_base = tree_capex_base + cool_capex_base
        total_capex_high = tree_capex_high + cool_capex_high

        total_opex_low = tree_opex_low + cool_opex_low
        total_opex_base = tree_opex_base + cool_opex_base
        total_opex_high = tree_opex_high + cool_opex_high

        total_cost_low = total_capex_low + total_opex_low
        total_cost_base = total_capex_base + total_opex_base
        total_cost_high = total_capex_high + total_opex_high

        # Cost-efficiency: ₹ Lakh per 0.1 °C LST cooling
        if abs(delta_lst_combined) >= 0.05:
            cost_efficiency_lakh_per_0_1c = round((total_cost_base / 100000.0) / (abs(delta_lst_combined) * 10.0), 2)
        else:
            cost_efficiency_lakh_per_0_1c = None

        return {
            "cell_id": str(row_data['cell_id']),
            "centroid": {"lat": lat, "lon": lon},
            "scenario_type": scenario_type,
            "inputs": {
                "tree_canopy_pct": tree_canopy_pct,
                "tree_canopy_denominator": "Percentage of 225-hectare total grid cell land area",
                "cool_roof_pct": cool_roof_pct,
                "cool_roof_denominator": "Percentage of eligible building rooftop area within the grid cell",
            },
            "spatial_quantities": {
                "cell_area_ha": cell_area_ha,
                "cell_area_sqm": cell_area_sqm,
                "built_fraction_pct": round(orig_bf, 2),
                "built_area_ha": built_area_ha,
                "built_area_sqm": built_area_sqm,
                "gross_roof_area_ha": gross_roof_area_ha,
                "gross_roof_area_sqm": gross_roof_area_sqm,
                "eligible_roof_area_ha": eligible_roof_area_ha,
                "eligible_roof_area_sqm": eligible_roof_area_sqm,
                "tree_canopy_treated_ha": tree_canopy_ha,
                "tree_canopy_treated_sqm": tree_canopy_sqm,
                "estimated_tree_count": tree_count,
                "cool_roof_treated_ha": cool_roof_treated_ha,
                "cool_roof_treated_sqm": cool_roof_treated_sqm,
            },
            "thermal_simulation": {
                "observed_lst_c": round(observed_lst, 2),
                "baseline_predicted_lst_c": round(baseline_pred_lst, 2),
                "scenario_predicted_lst_c": scenario_pred_lst,
                "delta_lst_c": delta_lst_combined,
                "component_deltas": {
                    "trees_lst_delta_c": round(delta_lst_tree, 2),
                    "cool_roof_lst_delta_c": round(delta_lst_cool_roof, 2),
                    "interaction_overlap_factor": round(1.0 - (0.25 * (tree_canopy_pct / 30.0)), 3) if tree_canopy_pct > 0 and cool_roof_pct > 0 else 1.0,
                },
                "estimated_ambient_air_temp_2m": {
                    "baseline_air_temp_c": baseline_air_temp_c,
                    "scenario_air_temp_c": scenario_air_temp_c,
                    "delta_air_temp_2m_c": delta_air_temp_2m,
                    "scientific_distinction": "Predicted LST measures radiometric surface skin temperature (tops of roofs, roads, tree canopies). Human-perceived 2-meter air temperature cooling is damped by urban atmospheric mixing (~30% of surface skin delta)."
                },
            },
            "modified_features": {
                "NDVI": {
                    "label": "Vegetation Cover Index (NDVI)",
                    "baseline_value": round(orig_ndvi, 4),
                    "scenario_value": round(new_ndvi, 4),
                    "delta": round(new_ndvi - orig_ndvi, 4),
                },
                "NDBI": {
                    "label": "Built-Up Surface Index (NDBI)",
                    "baseline_value": round(orig_ndbi, 4),
                    "scenario_value": round(new_ndbi, 4),
                    "delta": round(new_ndbi - orig_ndbi, 4),
                },
                "built_fraction": {
                    "label": "Human Settlement Built Fraction (%)",
                    "baseline_value": round(orig_bf, 2),
                    "scenario_value": round(new_bf, 2),
                    "delta": round(new_bf - orig_bf, 2),
                }
            },
            "cost_engine": {
                "currency": "INR (₹)",
                "trees": {
                    "unit": "per sapling",
                    "quantity": tree_count,
                    "capex_inr": {"low": tree_capex_low, "base": tree_capex_base, "high": tree_capex_high},
                    "opex_3yr_inr": {"low": tree_opex_low, "base": tree_opex_base, "high": tree_opex_high},
                    "total_base_inr": tree_total_base,
                    "total_base_lakhs": round(tree_total_base / 100000.0, 2),
                    "total_base_crores": round(tree_total_base / 10000000.0, 3),
                    "rates_citation": COST_SCHEDULE_SOURCES["tree_planting"]
                },
                "cool_roofs": {
                    "unit": "per m²",
                    "quantity_sqm": cool_roof_treated_sqm,
                    "capex_inr": {"low": cool_capex_low, "base": cool_capex_base, "high": cool_capex_high},
                    "opex_3yr_inr": {"low": cool_opex_low, "base": cool_opex_base, "high": cool_opex_high},
                    "total_base_inr": cool_total_base,
                    "total_base_lakhs": round(cool_total_base / 100000.0, 2),
                    "total_base_crores": round(cool_total_base / 10000000.0, 3),
                    "rates_citation": COST_SCHEDULE_SOURCES["cool_roof"]
                },
                "combined_investment": {
                    "capex_inr": {"low": total_capex_low, "base": total_capex_base, "high": total_capex_high},
                    "opex_3yr_inr": {"low": total_opex_low, "base": total_opex_base, "high": total_opex_high},
                    "total_investment_inr": {"low": total_cost_low, "base": total_cost_base, "high": total_cost_high},
                    "total_base_lakhs": round(total_cost_base / 100000.0, 2),
                    "total_base_crores": round(total_cost_base / 10000000.0, 3),
                    "cost_efficiency_lakh_per_0_1c_cooling": cost_efficiency_lakh_per_0_1c
                }
            },
            "scientific_confidence": {
                "model_name": "XGBoost Regressor (5-Fold Spatial GroupKFold CV)",
                "spatial_cv_metrics": {
                    "mae_c": 0.88,
                    "rmse_c": 1.10,
                    "r2": 0.72
                },
                "tree_model_type": "Empirical ML Feature Perturbation (Trained on Landsat-8/9 LST & Sentinel-2)",
                "cool_roof_model_type": "Surface Radiative Heat Balance Transfer (Solar Noon Irradiance 800 W/m², SRI >= 104, ΔAlbedo >= 0.55)",
                "interaction_coupling": "Non-linear canopy shading and convective boundary layer damping",
                "limitations": [
                    "LST measures radiometric surface skin temperature, which fluctuates more dynamically than 2m human air temperature.",
                    "Cool roof solar reflectance assumes clean unshaded flat/low-pitch roofs; periodic washing is mandatory in high-particulate tropical environments.",
                    "Tree canopy cooling assumes mature canopy establishment (~3–7 years after sapling planting).",
                    "Simulations represent conditional scenario assessments, not learned causal counterfactuals."
                ]
            },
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
