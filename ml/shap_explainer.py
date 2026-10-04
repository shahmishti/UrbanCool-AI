import os
import json
import numpy as np
import pandas as pd
import joblib
import shap
from typing import Dict, Any, List, Optional

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "processed", "mumbai_ml_features.csv")
MODEL_PATH = os.path.join(BASE_DIR, "ml", "models", "best_lst_model.joblib")
METADATA_PATH = os.path.join(BASE_DIR, "ml", "models", "model_metadata.json")

FEATURE_LABELS = {
    "NDVI": "Vegetation Cover Index (NDVI)",
    "NDBI": "Built-Up Surface Index (NDBI)",
    "NDWI": "Water Index (NDWI)",
    "MNDWI": "Modified Water Index (MNDWI)",
    "elevation": "Surface Elevation",
    "slope": "Terrain Slope",
    "built_fraction": "Human Settlement Built Fraction"
}

SCIENTIFIC_DISCLAIMER = (
    "These feature attributions represent statistical model associations from the trained XGBoost model "
    "and indicate feature contributions to the model's Land Surface Temperature (LST) prediction. "
    "They do not constitute causal evidence or human air temperature predictions."
)

class LSTModelExplainer:
    def __init__(self):
        self.df = None
        self.model = None
        self.feature_names = []
        self.explainer = None
        self.shap_values = None
        self.base_value = 0.0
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
        X = self.df[self.feature_names].values

        # Patch SHAP TreeExplainer UBJSON parsing for XGBoost base_score format compatibility
        try:
            import shap.explainers._tree as _st
            if hasattr(_st, "decode_ubjson_buffer") and not getattr(_st.decode_ubjson_buffer, "_is_patched", False):
                _orig_decode = _st.decode_ubjson_buffer
                def _patched_decode(fd):
                    jmodel = _orig_decode(fd)
                    try:
                        lmp = jmodel.get("learner", {}).get("learner_model_param", {})
                        if "base_score" in lmp and isinstance(lmp["base_score"], str):
                            lmp["base_score"] = lmp["base_score"].strip("[]")
                    except Exception:
                        pass
                    return jmodel
                _patched_decode._is_patched = True
                _st.decode_ubjson_buffer = _patched_decode
        except Exception:
            pass

        # Initialize SHAP TreeExplainer
        self.explainer = shap.TreeExplainer(self.model)
        shap_res = self.explainer(X)
        self.shap_values = shap_res.values
        
        base_val = shap_res.base_values
        if isinstance(base_val, np.ndarray):
            self.base_value = float(base_val[0])
        else:
            self.base_value = float(base_val)

        self._is_initialized = True

    def get_global_importance(self) -> Dict[str, Any]:
        self.initialize()
        mean_abs_shap = np.mean(np.abs(self.shap_values), axis=0)
        sorted_indices = np.argsort(mean_abs_shap)[::-1]

        rankings = []
        for idx in sorted_indices:
            feat = self.feature_names[idx]
            mean_shap = float(mean_abs_shap[idx])
            # Calculate correlation between feature value and SHAP value to determine direction
            feat_vals = self.df[feat].values
            shap_vals = self.shap_values[:, idx]
            corr = float(np.corrcoef(feat_vals, shap_vals)[0, 1]) if np.std(feat_vals) > 0 else 0.0

            rankings.append({
                "feature": feat,
                "label": FEATURE_LABELS.get(feat, feat),
                "mean_abs_shap": round(mean_shap, 4),
                "overall_impact_deg_c": f"±{mean_shap:.2f}°C",
                "correlation_with_shap": round(corr, 4),
                "general_direction": "Positively associated with higher LST predictions" if corr > 0 else "Negatively associated with higher LST predictions"
            })

        return {
            "model": "XGBoost Regressor",
            "target": "LST_C (Land Surface Temperature °C)",
            "sample_count": len(self.df),
            "base_value_c": round(self.base_value, 2),
            "feature_rankings": rankings,
            "disclaimer": SCIENTIFIC_DISCLAIMER
        }

    def _generate_plain_language_explanation(self, feat: str, value: float, shap_val: float) -> str:
        """Translates technical SHAP numbers into plain-language non-causal descriptions."""
        if feat == "built_fraction":
            val_fmt = f"{value:.1f}%"
        elif feat in ["elevation", "slope"]:
            val_fmt = f"{value:.1f} m" if feat == "elevation" else f"{value:.1f}°"
        else:
            val_fmt = f"{value:.3f}"

        if shap_val > 0:
            if feat in ["NDBI", "built_fraction"]:
                return f"High built-up characteristics (value: {val_fmt}) are one of the strongest factors pushing this location's model-estimated surface temperature upward by +{abs(shap_val):.2f}°C."
            elif feat in ["NDVI"]:
                return f"Lower vegetation density (NDVI: {val_fmt}) is associated with a higher predicted surface temperature by +{abs(shap_val):.2f}°C at this location."
            elif feat in ["elevation", "slope"]:
                return f"Lower terrain elevation ({val_fmt}) is associated with a higher predicted surface temperature by +{abs(shap_val):.2f}°C at this location."
            elif feat in ["NDWI", "MNDWI"]:
                return f"Low surface moisture / water index ({val_fmt}) is associated with an elevated predicted surface temperature by +{abs(shap_val):.2f}°C."
            else:
                return f"{FEATURE_LABELS.get(feat, feat)} (value: {val_fmt}) contributed +{abs(shap_val):.2f}°C to predicting higher LST at this location."
        else:
            if feat in ["NDVI"]:
                return f"Vegetation cover (NDVI: {val_fmt}) is associated with a lower predicted surface temperature by -{abs(shap_val):.2f}°C at this location."
            elif feat in ["elevation", "slope"]:
                return f"Higher elevation ({val_fmt}) is associated with a lower predicted surface temperature by -{abs(shap_val):.2f}°C at this location."
            elif feat in ["NDBI", "built_fraction"]:
                return f"Low built-up density (value: {val_fmt}) is associated with a lower predicted surface temperature by -{abs(shap_val):.2f}°C at this location."
            elif feat in ["NDWI", "MNDWI"]:
                return f"Higher moisture index ({val_fmt}) is associated with a reduced predicted surface temperature by -{abs(shap_val):.2f}°C."
            else:
                return f"{FEATURE_LABELS.get(feat, feat)} (value: {val_fmt}) contributed -{abs(shap_val):.2f}°C toward a lower predicted surface temperature."

    def explain_cell(self, cell_id: str) -> Dict[str, Any]:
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
            # Fallback: try matching cell_id as index
            try:
                idx = int(cell_id)
                match = self.df.iloc[[idx]]
            except (ValueError, IndexError):
                raise ValueError(f"Cell ID '{cell_id}' not found in dataset.")

        row_idx = match.index[0]
        row_data = match.iloc[0]

        observed_lst = float(row_data['LST_C'])
        lat = float(row_data['latitude'])
        lon = float(row_data['longitude'])

        row_shap = self.shap_values[row_idx]
        predicted_lst = self.base_value + float(np.sum(row_shap))

        contributors = []
        for i, feat in enumerate(self.feature_names):
            val = float(row_data[feat])
            s_val = float(row_shap[i])
            direction = "Higher" if s_val > 0 else "Lower"
            plain_lang = self._generate_plain_language_explanation(feat, val, s_val)

            contributors.append({
                "feature": feat,
                "label": FEATURE_LABELS.get(feat, feat),
                "observed_value": val,
                "shap_contribution_c": round(s_val, 4),
                "impact_formatted": f"{'+' if s_val > 0 else ''}{s_val:.2f}°C",
                "direction": direction,
                "plain_language": plain_lang
            })

        # Sort contributors by absolute SHAP value descending
        contributors.sort(key=lambda x: abs(x['shap_contribution_c']), reverse=True)

        # Top 3 key contributors for primary display
        top_contributors = contributors[:3]

        return {
            "cell_id": str(row_data['cell_id']),
            "centroid": {"lat": lat, "lon": lon},
            "observed_lst_c": round(observed_lst, 2),
            "predicted_lst_c": round(predicted_lst, 2),
            "base_value_c": round(self.base_value, 2),
            "prediction_residual_c": round(observed_lst - predicted_lst, 2),
            "headline_explanation": f"The model estimates an LST of {predicted_lst:.1f}°C for this location (observed: {observed_lst:.1f}°C). The strongest driver is {top_contributors[0]['label']}.",
            "top_contributors": top_contributors,
            "all_contributors": contributors,
            "disclaimer": SCIENTIFIC_DISCLAIMER
        }


# Global singleton instance
_explainer_instance = None

def get_explainer() -> LSTModelExplainer:
    global _explainer_instance
    if _explainer_instance is None:
        _explainer_instance = LSTModelExplainer()
        _explainer_instance.initialize()
    return _explainer_instance


if __name__ == "__main__":
    exp = get_explainer()
    print("\n=== Global Feature Importance ===")
    g_info = exp.get_global_importance()
    for item in g_info['feature_rankings']:
        print(f"  {item['label']} ({item['feature']}): Mean |SHAP| = {item['mean_abs_shap']:.4f}°C")

    sample_cell = exp.df.iloc[0]['cell_id']
    print(f"\n=== Local Explanation for Cell '{sample_cell}' ===")
    local_info = exp.explain_cell(sample_cell)
    print(f"Observed LST: {local_info['observed_lst_c']} °C | Predicted LST: {local_info['predicted_lst_c']} °C")
    print("Top 3 Contributors:")
    for c in local_info['top_contributors']:
        print(f"  - {c['label']}: {c['impact_formatted']} | {c['plain_language']}")
