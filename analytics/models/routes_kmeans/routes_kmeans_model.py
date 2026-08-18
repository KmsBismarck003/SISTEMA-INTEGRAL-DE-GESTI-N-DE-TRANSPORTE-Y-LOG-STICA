"""
ALGORITMO: K-MEANS SOBRE RUTAS (clusterización de rutas)
========================================================

¿Qué hace?
    Agrupa las rutas de entrega en "clusters" según su comportamiento mixto:
    características PLANEADAS (distancia, duración estimada) y comportamiento
    OPERATIVO OBSERVADO (número de viajes y retraso promedio real).

    Características usadas:
        - distance_km              : distancia de la ruta (km)
        - estimated_duration_min   : duración estimada (min)
        - avg_delay_min            : retraso promedio real de entregas cerradas
        - trips_count              : cantidad de viajes/entregas completados

¿Para qué sirve?
    Detecta grupos de rutas comparables (p. ej. "largas, lentas y crónicamente
    retrasadas" vs "cortas, rápidas y puntuales") para aplicar estrategias
    diferenciadas por grupo (tarifas, asignación de flota, tiempos).

IMPORTANTE: las rutas sin entregas se excluyen: clusterizarlas no tendría
sentido de negocio.
"""
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from db.mongodb import get_dw_db


def get_route_features_from_dw():
    """
    Construye la matriz de características de rutas desde el Data Warehouse.

    Cada ruta se describe por sus características planificadas (distancia,
    duración estimada) más su comportamiento operativo observado (número de
    viajes y retraso promedio sobre entregas completadas/cerradas, estados 4,5).
    Las rutas sin ninguna entrega quedan excluidas.

    Retorna:
        pd.DataFrame con columnas id, name, origin, destination, distance_km,
        estimated_duration_min, avg_delay_min, trips_count.
    """
    dw = get_dw_db()
    routes = list(dw["DIM_RUTA"].find({"activo": True}))
    if not routes:
        return pd.DataFrame()

    df_rt = pd.DataFrame(routes)
    df_rt["id"] = df_rt["id"].astype(str)

    # Comportamiento observado desde la tabla de hechos de entregas
    # (solo estados cerrados: 4=ENTREGADO, 5=COMPLETADO).
    fact = list(dw["FACT_ENTREGA"].find(
        {"estado_id": {"$in": [4, 5]}},
        {"ruta_id": 1, "delay_min": 1, "_id": 0},
    ))
    if not fact:
        return pd.DataFrame()

    df_fact = pd.DataFrame(fact)
    df_fact["ruta_id"] = df_fact["ruta_id"].astype(str)
    behaviour = df_fact.groupby("ruta_id").agg(
        trips_count=("ruta_id", "count"),
        avg_delay_min=("delay_min", "mean"),
    ).reset_index()

    merged = df_rt.merge(behaviour, left_on="id", right_on="ruta_id", how="inner")
    if merged.empty:
        return pd.DataFrame()

    merged = merged.rename(columns={
        "name": "name",
        "origin": "origin",
        "destination": "destination",
    })

    return merged[["id", "name", "origin", "destination", "distance_km",
                   "estimated_duration_min", "avg_delay_min", "trips_count"]]


def run_routes_kmeans(n_clusters=3):
    """Clusteriza rutas similares usando características planificadas + operativas.

    Los clusters permiten al negocio detectar grupos de rutas con comportamiento
    comparable (p. ej. rutas largas, lentas y crónicamente retrasadas vs cortas,
    rápidas y puntuales) y aplicar estrategias diferenciadas por grupo.

    Parámetros:
        n_clusters (int): número de grupos (2 a 6).

    Retorna un dict con points, centroids, features y cluster_labels.
    """
    df = get_route_features_from_dw()
    min_required = max(n_clusters, 3)
    if df.empty or len(df) < min_required:
        return {
            "error": "No hay suficientes rutas con entregas para realizar la clusterización.",
            "points": [],
            "centroids": [],
        }

    features = ["distance_km", "estimated_duration_min", "avg_delay_min", "trips_count"]
    X = df[features].values
    # Estandarización obligatoria para que K-Means no dé más peso a las variables
    # de mayor magnitud (p. ej. distancia) que a las menores (retraso promedio).
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X_scaled)
    df["cluster"] = labels

    points = []
    for _, row in df.iterrows():
        points.append({
            "id": row["id"],
            "name": row["name"],
            "label": f"{row['name']} ({row['origin']} → {row['destination']})",
            "origin": row["origin"],
            "destination": row["destination"],
            "distanceKm": round(float(row["distance_km"]), 2),
            "estimatedDurationMin": int(row["estimated_duration_min"]),
            "avgDelayMin": round(float(row["avg_delay_min"]), 1),
            "tripsCount": int(row["trips_count"]),
            "cluster": int(row["cluster"]),
        })

    # Centroides en escala original (interpretables para el negocio).
    centroids_scaled = kmeans.cluster_centers_
    centroids_orig = scaler.inverse_transform(centroids_scaled)
    centroids = [
        {
            "cluster": i,
            "distanceKm": round(float(center[0]), 2),
            "estimatedDurationMin": round(float(center[1]), 1),
            "avgDelayMin": round(float(center[2]), 1),
            "tripsCount": round(float(center[3]), 1),
        }
        for i, center in enumerate(centroids_orig)
    ]

    # Interpretación de negocio derivada dinámicamente de los centroides reales,
    # comparados contra las medias generales del conjunto de datos.
    mean_dist = float(df["distance_km"].mean()) if not df.empty else 100.0
    mean_delay = float(df["avg_delay_min"].mean()) if not df.empty else 15.0
    mean_trips = float(df["trips_count"].mean()) if not df.empty else 10.0

    labels_desc = []
    for c in centroids:
        desc_parts = []

        # Categoría por distancia
        if c["distanceKm"] > mean_dist * 1.2:
            desc_parts.append("Larga Distancia")
        elif c["distanceKm"] < mean_dist * 0.8:
            desc_parts.append("Corta Distancia")
        else:
            desc_parts.append("Distancia Media")

        # Categoría por retraso (umbrales mínimos de 10/20 min para evitar
        # clasificar como "retraso alto" a una ruta con 3 min de media).
        if c["avgDelayMin"] > max(20.0, mean_delay * 1.2):
            desc_parts.append("Retraso Alto")
        elif c["avgDelayMin"] < max(10.0, mean_delay * 0.8):
            desc_parts.append("Puntual")
        else:
            desc_parts.append("Retraso Moderado")

        # Categoría por frecuencia de viajes
        if c["tripsCount"] > mean_trips * 1.2:
            desc_parts.append("Alta Frecuencia")
        elif c["tripsCount"] < mean_trips * 0.8:
            desc_parts.append("Baja Frecuencia")
        else:
            desc_parts.append("Frecuencia Media")

        labels_desc.append(" - ".join(desc_parts))

    return {
        "points": points,
        "centroids": centroids,
        "features": features,
        "cluster_labels": labels_desc,
    }