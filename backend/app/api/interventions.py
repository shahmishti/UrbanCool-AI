import sys
import os
from fastapi import APIRouter, HTTPException, Query

# Add workspace root to sys.path to allow importing ml.intervention_planner
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.intervention_planner import get_planner

router = APIRouter(prefix="/api/interventions", tags=["Intervention Planning Prioritization"])


@router.get("")
def get_prioritized_intervention_candidates(
    limit: int = Query(50, ge=1, le=278, description="Number of top planning candidates to return")
):
    """
    Returns ranked Mumbai urban heat intervention planning candidates ordered by Planning Priority Score.
    Transparent formula combines heat severity (50%), vegetation deficit (30%), and built exposure (20%).
    Includes top SHAP model drivers, recommended scenario options, and plain-language rationale.
    """
    try:
        planner = get_planner()
        res = planner.get_ranked_planning_candidates(top_n=limit)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate intervention planning priorities: {str(e)}")
