"""
ALGORITMO: K-MEANS SOBRE LA FLOTA (clusterización de vehículos)
===============================================================

¿Qué hace?
    Agrupa los vehículos de la flota en "clusters" según su comportamiento
    operativo real, utilizando 3 características:
        - capacityKg          : capacidad de carga (kg)
        - odometerKm          : kilometraje recorrido (desgaste)
        - fuelEfficiency      : rendimiento de combustible promedio (km/L)

¿Para qué sirve?
    Permite a la empresa identificar grupos de vehículos con características
    similares (p. ej. "pesados, con alto desgaste y alto consumo") y aplicar
    estrategias diferenciadas de mantenimiento, renovación o reasignación.

¿Cómo funciona?
    1. Lee del Data Warehouse (sig_log_dw) los vehículos activos y su
       rendimiento real de combustible (FACT_COMBUSTIBLE).
    2. Estandariza las características (StandardScaler) para que todas las
       variables tengan la misma escala (imprescindible para K-Means).
    3. Ejecuta el algoritmo K-Means con n_clusters grupos.
    4. Traduce cada centroide a una etiqueta de negocio (pesado/ligero,
       desgaste alto/bajo, eficiente/alto consumo) comparando contra la media.

IMPORTANTE: solo se consideran vehículos con registros reales de combustible.
Los vehículos sin datos NO se incluyen (no se inventan valores).
"""
import pandas as pd
import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from db.mongodb import get_dw_db
import traceback


def get_fleet_features_from_dw():
    """
    Construye la matriz de características de los vehículos a partir del
    Data Warehouse preparado: kilometraje, capacidad y rendimiento promedio
    de combustible por vehículo.

    El rendimiento proviene de FACT_COMBUSTIBLE (registros reales); los
    vehículos sin registros de combustible se EXCLUYEN en lugar de asignarles
    un valor inventado de 5.0 km/L.

    Retorna: pd.DataFrame con columnas id, plate, brand, model, capacityKg,
             odometerKm, fuelEfficiency. Si no hay datos, retorna DataFrame vacío.
    """
    dw = get_dw_db()
    vehicles = list(dw["DIM_VEHICULO"].find({"activo": True}))
    if not vehicles:
        return pd.DataFrame()

    df = pd.DataFrame(vehicles)
    df["id"] = df["id"].astype(str)
    df["plate"] = df.get("placa", df.get("plate"))
    df["brand"] = df.get("marca", df.get("brand"))
    df["model"] = df.get("modelo", df.get("model"))

    # Real fuel efficiency from the fact table
    efficiency_map = {}
    fuel_facts = list(dw["FACT_COMBUSTIBLE"].find({}, {"vehicle_id": 1, "fuel_efficiency": 1, "_id": 0}))
    if fuel_facts:
        df_fuel = pd.DataFrame(fuel_facts)
        df_fuel["vehicle_id"] = df_fuel["vehicle_id"].astype(str)
        avg = df_fuel.groupby("vehicle_id")["fuel_efficiency"].mean().to_dict()
        efficiency_map = {str(k): float(v) for k, v in avg.items()}

    rows = []
    for _, r in df.iterrows():
        vid = str(r["id"])
        eff = efficiency_map.get(vid)
        if eff is None:
            # No fuel records: exclude, do not fabricate.
            continue
        capacity = float(r.get("capacity_kg", r.get("capacityKg", 0.0)))
        odometer = float(r.get("odometer_km", r.get("odometerKm", 0.0)))
        rows.append({
            "id": vid,
            "plate": r.get("plate"),
            "brand": r.get("brand"),
            "model": r.get("model"),
            "capacityKg": capacity,
            "odometerKm": odometer,
            "fuelEfficiency": eff,
        })

    return pd.DataFrame(rows)


def run_fleet_kmeans(n_clusters=3):
    """
    Ejecuta la clusterización K-Means de la flota completa.

    Parámetros:
        n_clusters (int): número de grupos a formar (2 a 6).

    Retorna un dict con:
        - points         : cada vehículo con sus características y su cluster.
        - centroids      : el "centro" de cada grupo en las unidades originales.
        - features       : nombres de las características usadas.
        - cluster_labels : descripción de negocio de cada cluster.
    Si no hay suficientes vehículos, retorna un dict con "error".
    """
    df = get_fleet_features_from_dw()
    if df.empty or len(df) < n_clusters:
        return {
            "error": "No hay suficientes vehículos con registros de combustible para realizar la clusterización.",
            "points": [],
            "centroids": [],
        }

    features = ["capacityKg", "odometerKm", "fuelEfficiency"]
    X = df[features].values
    # Estandarización: media 0 y desviación 1. Evita que variables con mayor
    # magnitud (km recorridos) dominen a las de menor escala (rendimiento).
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # random_state=42 fija la semilla para que el resultado sea reproducible;
    # n_init=10 ejecuta el algoritmo 10 veces y conserva el mejor.
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X_scaled)
    df["cluster"] = labels

    points = []
    for _, row in df.iterrows():
        points.append({
            "id": row["id"],
            "plate": row["plate"],
            "label": f"{row['brand']} {row['model']} ({row['plate']})",
            "capacityKg": float(row["capacityKg"]),
            "odometerKm": float(row["odometerKm"]),
            "fuelEfficiency": float(row["fuelEfficiency"]),
            "cluster": int(row["cluster"]),
        })

    # Los centroides están en la escala estandarizada; se regresan a las
    # unidades originales con inverse_transform para que sean interpretables.
    centroids_scaled = kmeans.cluster_centers_
    centroids_orig = scaler.inverse_transform(centroids_scaled)
    centroids = [
        {
            "cluster": i,
            "capacityKg": float(center[0]),
            "odometerKm": float(center[1]),
            "fuelEfficiency": float(center[2]),
        }
        for i, center in enumerate(centroids_orig)
    ]

    # Interpretación de negocio derivada dinámicamente de los centroides reales
    # (comparados contra la media general de la flota, no contra valores fijos).
    mean_cap = float(df["capacityKg"].mean()) if not df.empty else 5000.0
    mean_odo = float(df["odometerKm"].mean()) if not df.empty else 100000.0
    mean_eff = float(df["fuelEfficiency"].mean()) if not df.empty else 5.0

    labels_desc = []
    for c in centroids:
        desc_parts = []

        # Categoría por capacidad de carga
        if c["capacityKg"] > mean_cap * 1.2:
            desc_parts.append("Pesado")
        elif c["capacityKg"] < mean_cap * 0.8:
            desc_parts.append("Ligero")
        else:
            desc_parts.append("Mediano")

        # Categoría por kilometraje (desgaste)
        if c["odometerKm"] > mean_odo * 1.2:
            desc_parts.append("Desgaste Alto")
        elif c["odometerKm"] < mean_odo * 0.8:
            desc_parts.append("Desgaste Bajo")
        else:
            desc_parts.append("Desgaste Moderado")

        # Categoría por rendimiento de combustible
        if c["fuelEfficiency"] > mean_eff * 1.1:
            desc_parts.append("Eficiente")
        elif c["fuelEfficiency"] < mean_eff * 0.9:
            desc_parts.append("Alto Consumo")
        else:
            desc_parts.append("Consumo Promedio")

        labels_desc.append(" - ".join(desc_parts))

    return {
        "points": points,
        "centroids": centroids,
        "features": features,
        "cluster_labels": labels_desc,
    }