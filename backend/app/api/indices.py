from fastapi import APIRouter, Response, status
from app.services.earth_engine import compute_mumbai_indices

router = APIRouter(prefix="/api/indices", tags=["Environmental Driver Indices"])


@router.get("/mumbai")
def get_mumbai_indices_data(response: Response, start_date: str = "2023-01-01", end_date: str = "2024-12-31"):
    result = compute_mumbai_indices(start_date=start_date, end_date=end_date)
    if result.get("status") == "error":
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    elif result.get("status") == "no_data":
        response.status_code = status.HTTP_404_NOT_FOUND
    return result
