"""
ALGORITMO: PCA SOBRE LA FLOTA (Análisis de Componentes Principales)
===================================================================

¿Qué hace?
    Reduce la dimensionalidad de las características de la flota (capacidad,
    kilometraje, rendimiento de combustible y antigüedad) a solo 2 componentes
    principales, preservando la mayor varianza posible de los datos.

¿Para qué sirve?
    Permite VISUALIZAR la flota en un plano 2D (scatter plot) y descubrir
    patrones/grupos de vehículos similares que no se verían con 4 dimensiones.
    Los "loadings" indican qué variable original pesa más en cada componente.

¿Cómo funciona?
    1. Lee vehículos activos del Data Warehouse y su rendimiento real de
       combustible (los vehículos sin registros se excluyen).
    2. Calcula la antigüedad (años) a partir del año del vehículo.
    3. Estandariza y aplica PCA con 2 componentes.
    4. Retorna las coordenadas 2D de cada vehículo, la varianza explicada y
       los loadings de cada variable sobre cada componente.
"""
import pandas as pd
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from db.mongodb import get_dw_db
import datetime


def run_fleet_pca():
    """
    Ejecuta PCA sobre variables de la flota (capacidad, kilometraje, rendimiento
    de combustible, antigüedad) usando datos reales del DW. Los vehículos sin
    registros de combustible se excluyen en lugar de asignarles valores inventados.

    Retorna un dict con:
        - points             : coordenadas (x, y) de cada vehículo en el plano PCA.
        - explained_variance : proporción de varianza explicada por cada componente.
        - loadings           : peso de cada característica en cada componente.
    Si no hay datos suficientes, retorna un dict con "error".
    """
    dw = get_dw_db()
    vehicles = list(dw["DIM_VEHICULO"].find({"activo": True}))
    if not vehicles:
        return {"error": "No hay vehículos en el Data Warehouse.", "points": [], "explained_variance": [], "loadings": {}}

    # Rendimiento real de combustible por vehículo (media de sus registros).
    efficiency_map = {}
    fuel_facts = list(dw["FACT_COMBUSTIBLE"].find({}, {"vehicle_id": 1, "fuel_efficiency": 1, "_id": 0}))
    if fuel_facts:
        df_fuel = pd.DataFrame(fuel_facts)
        df_fuel["vehicle_id"] = df_fuel["vehicle_id"].astype(str)
        avg = df_fuel.groupby("vehicle_id")["fuel_efficiency"].mean().to_dict()
        efficiency_map = {str(k): float(v) for k, v in avg.items()}

    current_year = datetime.datetime.now().year
    rows = []
    for v in vehicles:
        vid = str(v["id"])
        eff = efficiency_map.get(vid)
        if eff is None:
            continue  # Vehículo sin datos de combustible: se excluye.
        year = int(v.get("año", v.get("year", current_year - 5)))
        rows.append({
            "id": vid,
            "plate": v.get("placa", v.get("plate")),
            "label": f"{v.get('marca', v.get('brand'))} {v.get('modelo', v.get('model'))}",
            "capacityKg": float(v.get("capacity_kg", v.get("capacityKg", 0.0))),
            "odometerKm": float(v.get("odometer_km", v.get("odometerKm", 0.0))),
            "fuelEfficiency": eff,
            "ageYears": current_year - year,  # Antigüedad del vehículo en años.
        })

    # PCA con 2 componentes requiere al menos 3 muestras; si hay menos, no es viable.
    if len(rows) < 3:
        return {
            "error": "No hay suficientes vehículos con datos de combustible para realizar PCA.",
            "points": [],
            "explained_variance": [],
            "loadings": {},
        }

    df = pd.DataFrame(rows)
    features = ["capacityKg", "odometerKm", "fuelEfficiency", "ageYears"]
    X = df[features].values
    # Estandarización: PCA se basa en varianza, por lo que todas las variables
    # deben estar en la misma escala para que ninguna domine.
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    pca = PCA(n_components=2)
    X_pca = pca.fit_transform(X_scaled)

    points = []
    for idx, row in df.iterrows():
        points.append({
            "id": row["id"],
            "plate": row["plate"],
            "label": row["label"],
            "x": float(X_pca[idx, 0]),
            "y": float(X_pca[idx, 1]),
            "capacityKg": float(row["capacityKg"]),
            "odometerKm": float(row["odometerKm"]),
            "fuelEfficiency": float(row["fuelEfficiency"]),
            "ageYears": int(row["ageYears"]),
        })

    # Loadings: peso de cada característica original sobre cada componente.
    # Un |valor| alto significa que esa variable contribuye fuertemente al componente.
    loadings = {}
    for feature_idx, feature_name in enumerate(features):
        loadings[feature_name] = {
            "pc1": float(pca.components_[0, feature_idx]),
            "pc2": float(pca.components_[1, feature_idx]),
        }

    return {
        "points": points,
        "explained_variance": [float(v) for v in pca.explained_variance_ratio_],
        "loadings": loadings,
    }