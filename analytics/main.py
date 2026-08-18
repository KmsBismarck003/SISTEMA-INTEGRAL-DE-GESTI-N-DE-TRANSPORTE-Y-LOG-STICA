"""
MICROSERVICIO DE ANALYTICS Y MACHINE LEARNING DEL SIG-LOG
=========================================================

Este módulo es el PUNTO DE ENTRADA (entry point) del microservicio de analítica.
Expone una API REST (FastAPI) con todos los análisis y algoritmos del sistema:

    - /api/analytics/kmeans          -> Clusterización de la flota (K-Means)
    - /api/analytics/routes-kmeans   -> Clusterización de rutas (K-Means)
    - /api/analytics/pca             -> Análisis de componentes principales (PCA)
    - /api/analytics/fuel-diagnostics-> Diagnóstico de combustible/mantenimiento
    - /api/analytics/maintenance-prediction -> Predicción de costos de mantenimiento
    - /api/analytics/predict-delay   -> Predicción de retraso de una entrega
    - /api/analytics/train           -> Entrenar/re-entrenar el modelo de retraso
    - /api/analytics/delay-model-status -> Estado del modelo de retraso
    - /api/analytics/operational-reports -> Reportes operativos (26 métricas)
    - /api/analytics/routing/*       -> Optimización de rutas (Dijkstra + ML)

Todos los endpoints (salvo / y /health) requieren autenticación JWT, que se
valida en security.py usando el mismo secreto compartido del backend Spring.

Para ejecutarlo:  uvicorn main:app --port 8000  (o el puerto en ANALYTICS_PORT).
"""
from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import os
import sys

# Agrega la ruta del workspace al system path para garantizar que los paquetes
# (models, etl, routing, db, config, security) se descubran correctamente.
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from models.kmeans import run_fleet_kmeans
from models.routes_kmeans import run_routes_kmeans
from models.pca import run_fleet_pca
from models.delay_predictor import train_delay_model, predict_delivery_delay, get_model_status
from models.fuel_diagnostic import run_fleet_diagnostics
from models.maintenance_predictor import run_maintenance_prediction
from models.operational_reports import run_operational_reports
from security import get_current_user_claims
from config import CORS_ORIGIN
from routing.api.routes import router as graph_routing_router

app = FastAPI(
    title="SIG-LOG Analytics & Machine Learning Service",
    description="Microservicio de ETL, análisis estadístico y predicción de machine learning para el SIG-LOG.",
    version="1.1.0"
)

# Register graph routing router
app.include_router(graph_routing_router)

# CORS configuration restricted to the frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=[CORS_ORIGIN],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

class PredictionRequest(BaseModel):
    routeId: str
    scheduledTime: str
    estimatedDurationMin: int

@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "SIG-LOG Analytics Service",
        "version": "1.1.0"
    }

@app.get("/health")
def health_check():
    return {"status": "UP"}

@app.get("/api/analytics/kmeans")
def get_kmeans(
    n_clusters: int = Query(3, ge=2, le=6),
    _: dict = Depends(get_current_user_claims),
):
    try:
        result = run_fleet_kmeans(n_clusters=n_clusters)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/routes-kmeans")
def get_routes_kmeans(
    n_clusters: int = Query(3, ge=2, le=6),
    _: dict = Depends(get_current_user_claims),
):
    try:
        result = run_routes_kmeans(n_clusters=n_clusters)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/pca")
def get_pca(_: dict = Depends(get_current_user_claims)):
    try:
        result = run_fleet_pca()
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/fuel-diagnostics")
def get_fuel_diagnostics(_: dict = Depends(get_current_user_claims)):
    try:
        result = run_fleet_diagnostics()
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/maintenance-prediction")
def get_maintenance_prediction(
    odometer: float = Query(None),
    age: float = Query(None),
    _: dict = Depends(get_current_user_claims),
):
    try:
        result = run_maintenance_prediction(target_odometer=odometer, target_age=age)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analytics/predict-delay")
def predict_delay(req: PredictionRequest, _: dict = Depends(get_current_user_claims)):
    try:
        delay = predict_delivery_delay(
            route_id=req.routeId,
            scheduled_time=req.scheduledTime,
            estimated_duration_min=req.estimatedDurationMin
        )
        return {"predictedDelayMin": delay}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analytics/train")
def train_model(_: dict = Depends(get_current_user_claims)):
    try:
        success, message = train_delay_model()
        return {"success": success, "message": message}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/delay-model-status")
def delay_model_status(_: dict = Depends(get_current_user_claims)):
    try:
        return get_model_status()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/operational-reports")
def get_operational_reports(
    year: int = Query(None),
    month: int = Query(None),
    plant: str = Query(None),
    vehicle_id: str = Query(None),
    operator_id: str = Query(None),
    route_id: str = Query(None),
    status: str = Query(None),
    incident: str = Query(None),
    _: dict = Depends(get_current_user_claims),
):
    try:
        filters = {
            "year": year,
            "month": month,
            "plant": plant,
            "vehicle_id": vehicle_id,
            "operator_id": operator_id,
            "route_id": route_id,
            "status": status,
            "incident": incident
        }
        filters = {k: v for k, v in filters.items() if v is not None}
        return run_operational_reports(filters=filters)
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    # Get port from environment or default to 8000
    port = int(os.getenv("ANALYTICS_PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)