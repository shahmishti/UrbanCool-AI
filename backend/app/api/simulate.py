import sys
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

# Add workspace root to sys.path to allow importing ml.scenario_simulator
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.scenario_simulator import get_simulator

router = APIRouter(prefix="/api/simulate", tags=["Cooling Scenario Simulation"])


class ScenarioRequest(BaseModel):
    cell_id: str = Field(..., example="cell-001", description="Target 1.5 km Mumbai grid cell ID")
    intervention_type: str = Field(
        ...,
        example="urban_greening",
        description="Type of intervention: 'urban_greening', 'green_roofs', 'cool_roofs', or 'blue_green_infrastructure'"
    )
    intensity_pct: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        example=20.0,
        description="Scenario intensity / coverage percentage (0.0 to 100.0%)"
    )


@router.post("")
def run_cooling_scenario_simulation(req: ScenarioRequest):
    """
    Simulates a hypothetical urban cooling intervention scenario for a selected Mumbai grid cell.
    Evaluates ML feature substitution for supported spectral features (NDVI, NDBI, MNDWI, built_fraction),
    or literature/physics-informed thermal estimation for non-spectral interventions (cool roof albedo).
    """
    try:
        simulator = get_simulator()
        res = simulator.simulate_scenario(
            cell_id=req.cell_id,
            intervention_type=req.intervention_type,
            intensity_pct=req.intensity_pct
        )
        return res
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")
