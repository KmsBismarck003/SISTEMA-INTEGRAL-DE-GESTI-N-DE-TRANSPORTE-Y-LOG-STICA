from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class RouteNode(BaseModel):
    name: str
    lat: float
    lng: float

class RouteEdge(BaseModel):
    origin: str
    destination: str
    distance_km: float
    duration_min: int

class OptimizationAlternative(BaseModel):
    routeId: Optional[str] = None
    name: str
    origin: str
    destination: str
    originLat: float
    originLng: float
    destinationLat: float
    destinationLng: float
    distanceKm: float
    estimatedDurationMin: int
    geometry: Optional[str] = None
    provider: str = "DIJKSTRA"
    calculatedAt: datetime = Field(default_factory=datetime.utcnow)
    totalScore: float = 0.0
    scoringFactors: Dict[str, Any] = Field(default_factory=dict)

class OptimizationRecommendation(BaseModel):
    id: Optional[str] = None
    origin: str
    destination: str
    originLat: Optional[float] = None
    originLng: Optional[float] = None
    destinationLat: Optional[float] = None
    destinationLng: Optional[float] = None
    alternatives: List[OptimizationAlternative] = []
    selectedAlternativeIndex: Optional[int] = None
    selectedRouteId: Optional[str] = None
    vehicleId: Optional[str] = None
    operatorId: Optional[str] = None
    status: str = "PENDING"  # PENDING, ACCEPTED, REJECTED
    calculatedAt: datetime = Field(default_factory=datetime.utcnow)
    decisionTimestamp: Optional[datetime] = None
    requestedBy: str = "SYSTEM"
    recommendationReason: str = ""
    criterio: str = "distancia"  # distancia, tiempo
    active: bool = True
