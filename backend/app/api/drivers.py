import sys
import os
from fastapi import APIRouter, HTTPException

# Add workspace root to sys.path to allow importing ml.shap_explainer
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.shap_explainer import get_explainer

router = APIRouter(prefix="/api/drivers", tags=["Model Driver Explanations"])


@router.get("/global")
def get_global_driver_importance():
    """
    Returns global feature importance rankings across all Mumbai land cells based on mean absolute SHAP values.
    """
    try:
        explainer = get_explainer()
        return explainer.get_global_importance()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate global driver importances: {str(e)}")


@router.get("/{cell_id}")
def get_local_cell_driver_explanation(cell_id: str):
    """
    Returns local SHAP feature attributions and plain-language model explanations for a specific grid cell / hotspot.
    """
    try:
        explainer = get_explainer()
        explanation = explainer.explain_cell(cell_id)
        return explanation
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate cell driver explanation: {str(e)}")
