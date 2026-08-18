from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from security import get_current_user_claims
from routing.application.service import RoutingApplicationService
from routing.domain.models import OptimizationRecommendation

router = APIRouter(
    prefix="/api/analytics/routing",
    tags=["routing"]
)

# Instantiate application service
service = RoutingApplicationService()

class RouteCalculateRequest(BaseModel):
    origin: str
    destination: str
    criterion: str = "distancia"  # "distancia" o "tiempo"
    vehicleId: Optional[str] = None
    operatorId: Optional[str] = None

@router.get("/nodes")
def get_nodes(_: dict = Depends(get_current_user_claims)):
    try:
        return service.get_available_nodes()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/vehicles")
def get_vehicles(claims: dict = Depends(get_current_user_claims)):
    try:
        vehicles = service.get_active_vehicles()
        role = claims.get("role")
        branch = claims.get("branch")
        if role == "SUPERVISOR" and branch:
            vehicles = [v for v in vehicles if v.get("branch") and v.get("branch").lower() == branch.lower()]
        return vehicles
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/operators")
def get_operators(claims: dict = Depends(get_current_user_claims)):
    try:
        operators = service.get_active_operators()
        role = claims.get("role")
        branch = claims.get("branch")
        if role == "SUPERVISOR" and branch:
            operators = [op for op in operators if op.get("branch") and op.get("branch").lower() == branch.lower()]
        return operators
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/calculate", response_model=OptimizationRecommendation)
def calculate_route(req: RouteCalculateRequest, claims: dict = Depends(get_current_user_claims)):
    username = claims.get("sub", "SYSTEM")
    try:
        if not req.origin.strip() or not req.destination.strip():
            raise HTTPException(status_code=400, detail="El origen y el destino son campos obligatorios.")
        
        # Verify valid criterion
        if req.criterion not in ("distancia", "tiempo"):
            raise HTTPException(status_code=400, detail="El criterio debe ser 'distancia' o 'tiempo'.")
            
        return service.calculate_and_recommend(
            origin=req.origin,
            destination=req.destination,
            criterion=req.criterion,
            vehicle_id=req.vehicleId,
            operator_id=req.operatorId,
            username=username
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/recommendations/{rec_id}/accept", response_model=OptimizationRecommendation)
def accept_recommendation(
    rec_id: str,
    alternativeIndex: int = Query(..., alias="alternativeIndex"),
    claims: dict = Depends(get_current_user_claims)
):
    username = claims.get("sub", "SYSTEM")
    try:
        rec = service.accept_recommendation(rec_id, alternativeIndex, username)
        if not rec:
            raise HTTPException(status_code=404, detail="Recomendación no encontrada.")
        return rec
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/recommendations/{rec_id}/reject", response_model=OptimizationRecommendation)
def reject_recommendation(rec_id: str, claims: dict = Depends(get_current_user_claims)):
    username = claims.get("sub", "SYSTEM")
    try:
        rec = service.reject_recommendation(rec_id, username)
        if not rec:
            raise HTTPException(status_code=404, detail="Recomendación no encontrada.")
        return rec
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history", response_model=List[OptimizationRecommendation])
def get_history(_: dict = Depends(get_current_user_claims)):
    try:
        return service.get_history()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
