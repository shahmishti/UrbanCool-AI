from fastapi import APIRouter, Response, status
from app.services.earth_engine import get_earth_engine_status

router = APIRouter(prefix="/api/earth-engine", tags=["Earth Engine"])


@router.get("/status")
def earth_engine_status(response: Response):
    result = get_earth_engine_status()
    if not result.get("earth_engine", False):
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    return result
