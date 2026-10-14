"""
Safe Route Calculation & Segment Risk Evaluation Endpoints.
"""

from fastapi import APIRouter, HTTPException, status
from ...services.routing_service import RoutingService
from ...schemas.schemas import RouteCalculateRequest, RouteResponse

router = APIRouter(prefix="/routes", tags=["Safe Routes"])

@router.post("/calculate", response_model=RouteResponse)
def calculate_safe_route(req: RouteCalculateRequest):
    service = RoutingService()
    try:
        route_result = service.calculate_safe_route(
            origin_lat=req.origin_lat,
            origin_lon=req.origin_lon,
            dest_lat=req.dest_lat,
            dest_lon=req.dest_lon,
            origin_name=req.origin_name,
            dest_name=req.dest_name,
            travel_hour=req.travel_hour or 20,
            is_weekend=req.is_weekend or 0
        )
        return route_result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Route risk computation failed: {str(e)}"
        )
