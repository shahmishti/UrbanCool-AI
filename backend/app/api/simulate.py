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


from typing import Optional

class ScenarioRequest(BaseModel):
    cell_id: str = Field(..., example="cell-115", description="Target 1.5 km Mumbai grid cell ID")
    intervention_type: Optional[str] = Field(
        "combined",
        example="combined",
        description="Type of intervention: 'combined', 'urban_greening', 'green_roofs', 'cool_roofs', or 'blue_green_infrastructure'"
    )
    intensity_pct: Optional[float] = Field(
        20.0,
        ge=0.0,
        le=100.0,
        example=20.0,
        description="Legacy single scenario intensity (0.0 to 100.0%)"
    )
    tree_canopy_pct: Optional[float] = Field(
        None,
        ge=0.0,
        le=30.0,
        example=10.0,
        description="Target additional tree canopy coverage as % of total cell land area (225 ha)"
    )
    cool_roof_pct: Optional[float] = Field(
        None,
        ge=0.0,
        le=100.0,
        example=45.0,
        description="Target cool roof reflective coating as % of eligible rooftop area"
    )


@router.post("")
def run_cooling_scenario_simulation(req: ScenarioRequest):
    """
    Simulates an urban cooling intervention scenario for a selected Mumbai grid cell.
    Supports both combined multi-intervention simulations (tree canopy + cool roofs with CPWD/BMC cost calculations)
    and single-intervention legacy models.
    """
    try:
        simulator = get_simulator()
        if (
            req.tree_canopy_pct is not None
            or req.cool_roof_pct is not None
            or req.intervention_type in ["combined", "custom_combined"]
        ):
            tree_pct = req.tree_canopy_pct if req.tree_canopy_pct is not None else (
                req.intensity_pct if req.intervention_type == "urban_greening" else 10.0
            )
            cool_pct = req.cool_roof_pct if req.cool_roof_pct is not None else (
                req.intensity_pct if req.intervention_type == "cool_roofs" else 45.0
            )
            return simulator.simulate_combined_scenario(
                cell_id=req.cell_id,
                tree_canopy_pct=tree_pct,
                cool_roof_pct=cool_pct
            )

        # Legacy single-intervention path
        return simulator.simulate_scenario(
            cell_id=req.cell_id,
            intervention_type=req.intervention_type or "urban_greening",
            intensity_pct=req.intensity_pct if req.intensity_pct is not None else 20.0
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@router.get("/combined")
def get_combined_cooling_simulation(
    cell_id: str = "cell-115",
    tree_canopy_pct: float = 10.0,
    cool_roof_pct: float = 45.0
):
    """
    GET endpoint for the Climate Twin combined intervention scenario (10% tree canopy + 45% cool roofs).
    Includes physical quantities (ha, m², saplings), non-linear LST and ambient 2m air temperature deltas,
    and CPWD/BMC cost estimates.
    """
    try:
        simulator = get_simulator()
        return simulator.simulate_combined_scenario(
            cell_id=cell_id,
            tree_canopy_pct=tree_canopy_pct,
            cool_roof_pct=cool_roof_pct
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")
