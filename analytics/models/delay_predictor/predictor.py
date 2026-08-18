"""
ALGORITMO: PREDICCIÓN DE RETRASOS EN ENTREGAS (Machine Learning)
================================================================

¿Qué hace?
    Predice cuántos MINUTOS de retraso tendrá una entrega, dado:
        - distanceKm            : distancia de la ruta (km)
        - estimatedDurationMin  : duración estimada (min)
        - scheduledHour         : hora programada (ej. "08:00" -> 8.0)
        - dayOfWeek             : día de la semana (0=Lunes)
        - month                 : mes del año

¿Para qué sirve?
    Anticipa el riesgo de retraso de una entrega para que la operación pueda
    tomar acciones preventivas (reasignar, avisar al cliente, ajustar horarios).

¿Cómo funciona?
    - train_delay_model(): arma el dataset desde FACT_ENTREGA del DW (o de la
      colección operacional como respaldo), divide en train/test (75/25),
      estandariza y entrena un "torneo" de modelos (RandomForest, GradientBoosting,
      Ridge) eligiendo el mejor R². Guarda el modelo, el escalador y la metadata
      como artefactos joblib/json. Se requieren al menos 30 registros.
    - predict_delivery_delay(): carga los artefactos, construye el vector con los
      datos de la entrega en cuestión, lo estandariza con el mismo escalador y
      predice. Nunca devuelve retrasos negativos.
"""
import os
import json
import datetime
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler
import joblib
from db.mongodb import get_db, get_dw_db

# Rutas donde se persisten los artefactos del modelo entrenado.
MODEL_PATH = os.path.join(os.path.dirname(__file__), "delay_model.joblib")
SCALER_PATH = os.path.join(os.path.dirname(__file__), "scaler.joblib")
METADATA_PATH = os.path.join(os.path.dirname(__file__), "delay_metadata.json")

# Cantidad mínima de registros para poder entrenar (umbral de confiabilidad).
MIN_RECORDS = 30


def parse_hour(time_str):
    """
    Convierte una hora en formato "HH:MM" a un número decimal (ej. "08:30" -> 8.5).
    Si no puede parsearse, devuelve 8.0 (hora por defecto de operación).
    """
    try:
        if not time_str or ":" not in time_str:
            return 8.0
        parts = time_str.split(":")
        return float(parts[0]) + float(parts[1]) / 60.0
    except Exception:
        return 8.0


def build_delay_dataset():
    """Construye el dataset para predecir retrasos desde FACT_ENTREGA del DW
    cuando está disponible; si no, cae a la colección operacional de entregas."""
    dw = get_dw_db()
    records = []

    try:
        if dw is not None and "FACT_ENTREGA" in dw.list_collection_names():
            facts = list(dw["FACT_ENTREGA"].find({}, {"_id": 0}))
            if facts:
                df = pd.DataFrame(facts)
                for _, r in df.iterrows():
                    records.append({
                        "distanceKm": float(r.get("distance_km", 0.0) or 0.0),
                        "estimatedDurationMin": float(r.get("estimated_duration_min", 0.0) or 0.0),
                        "scheduledHour": parse_hour(r.get("scheduled_hour", "08:00")),
                        "delayMin": float(r.get("delay_min", 0.0) or 0.0),
                        "dayOfWeek": int(r.get("day_of_week", 0) or 0),
                        "month": int(r.get("month", 1) or 1),
                    })
    except Exception:
        pass

    if not records:
        # Respaldo: colección operacional (solo entregas entregadas/cerradas).
        deliveries = list(get_db()["deliveries"].find({"status": "ENTREGADO"}))
        routes = {str(r["_id"]): r for r in get_db()["routes"].find()}
        for d in deliveries:
            rid = str(d.get("routeId"))
            route = routes.get(rid)
            if not route:
                continue
            date = d.get("date")
            records.append({
                "distanceKm": float(route.get("distanceKm", 100.0)),
                "estimatedDurationMin": float(d.get("estimatedDurationMin", 120.0)),
                "scheduledHour": parse_hour(d.get("scheduledTime", "08:00")),
                "delayMin": float(d.get("delayMin", 0)),
                "dayOfWeek": date.weekday() if date is not None else 0,
                "month": date.month if date is not None else 1,
            })

    return pd.DataFrame(records)


def _load_metadata():
    """Lee los metadatos (métricas, fecha de entrenamiento) del modelo entrenado."""
    if os.path.exists(METADATA_PATH):
        try:
            with open(METADATA_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return None
    return None


def _save_metadata(meta):
    """Persiste la metadata del modelo entrenado."""
    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)


def train_delay_model(force=False):
    """Entrena (y evalúa con división train/test) el modelo de retraso sobre
    datos reales. Persiste artefactos + metadata.

    Retorna (success, message): success indica si se pudo entrenar, y message
    explica el resultado o la razón de la falla.
    """
    df = build_delay_dataset()
    n = len(df)
    if n < MIN_RECORDS:
        return False, f"Datos insuficientes para entrenar el modelo ({n} registros, se requieren {MIN_RECORDS})."

    features = ["distanceKm", "estimatedDurationMin", "scheduledHour", "dayOfWeek", "month"]
    X = df[features].values
    y = df["delayMin"].values

    # División train/test: se entrena con 75% y se evalúa con 25% nunca vistos.
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

    # Estandarización: el modelo y el escalador se guardan juntos para que en la
    # predicción se aplique exactamente la misma transformación.
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Torneo de modelos: entrena varios algoritmos y elige el que mejor se
    # comporta en datos no vistos (el de mejor R²; si todos son malos, menor MAE).
    models = {
        "RandomForest": RandomForestRegressor(n_estimators=100, random_state=42, max_depth=8),
        "GradientBoosting": GradientBoostingRegressor(n_estimators=100, random_state=42, max_depth=4, learning_rate=0.1),
        "Ridge": Ridge(alpha=1.0)
    }

    best_name = None
    best_model = None
    best_r2 = -99999.0
    best_mae = 99999.0
    best_rmse = 99999.0

    for name, m in models.items():
        try:
            m.fit(X_train_scaled, y_train)
            pred = m.predict(X_test_scaled)
            r2_val = float(r2_score(y_test, pred))
            mae_val = float(mean_absolute_error(y_test, pred))
            rmse_val = float(np.sqrt(mean_squared_error(y_test, pred)))

            # Elige el modelo con mejor R²; si ambos son malos/negativos, el de menor MAE.
            if r2_val > best_r2:
                best_r2 = r2_val
                best_mae = mae_val
                best_rmse = rmse_val
                best_name = name
                best_model = m
            elif best_r2 <= 0.0 and mae_val < best_mae:
                best_r2 = r2_val
                best_mae = mae_val
                best_rmse = rmse_val
                best_name = name
                best_model = m
        except Exception:
            pass

    if best_model is None:
        # Respaldo: si ningún modelo entrenó, se usa RandomForest simple.
        best_name = "RandomForest"
        best_model = RandomForestRegressor(n_estimators=50, random_state=42, max_depth=6)
        best_model.fit(X_train_scaled, y_train)
        pred = best_model.predict(X_test_scaled)
        best_r2 = float(r2_score(y_test, pred))
        best_mae = float(mean_absolute_error(y_test, pred))
        best_rmse = float(np.sqrt(mean_squared_error(y_test, pred)))

    model = best_model
    mae = float(best_mae)
    rmse = float(best_rmse)
    r2 = float(best_r2)

    # Persistencia de los artefactos para poder predecir después sin re-entrenar.
    joblib.dump(model, MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)

    metadata = {
        "trained_at": pd.Timestamp.now().isoformat(),
        "dataset_size": n,
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "features": features,
        "algorithm": best_name,
        "metrics": {"mae": round(mae, 2), "rmse": round(rmse, 2), "r2": round(r2, 4)},
    }
    _save_metadata(metadata)

    return True, f"Modelo re-entrenado con {n} registros usando {best_name}. MAE={mae:.2f} min, R²={r2:.4f}."


def get_model_status():
    """Devuelve el estado del modelo entrenado, incluyendo métricas reales de
    evaluación e información del dataset usado."""
    if not (os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH)):
        return {"trained": False, "reason": "Modelo no entrenado. Ejecute /api/analytics/train."}
    metadata = _load_metadata()
    if metadata is None:
        return {"trained": True, "reason": "Modelo entrenado sin metadatos de evaluación."}
    return {"trained": True, "metadata": metadata}


def predict_delivery_delay(route_id: str, scheduled_time: str, estimated_duration_min: int) -> float:
    """
    Predice el retraso (en minutos) de una entrega concreta.

    Parámetros:
        route_id: identificador de la ruta.
        scheduled_time: hora programada ("HH:MM").
        estimated_duration_min: duración estimada de la entrega.

    Retorna: minutos de retraso predichos (siempre >= 0).
    Lanza ValueError si el modelo no está entrenado o falla al cargarse.
    """
    db = get_db()
    dw = get_dw_db()

    # Obtiene la distancia de la ruta desde el DW (o desde la colección operacional).
    distance = 150.0
    try:
        if dw is not None and "DIM_RUTA" in dw.list_collection_names():
            route_doc = dw["DIM_RUTA"].find_one({"id": route_id})
            if route_doc:
                distance = float(route_doc.get("distance_km", 150.0))
        else:
            from bson import ObjectId
            route = db["routes"].find_one({"_id": ObjectId(route_id)})
            if route:
                distance = float(route.get("distanceKm", 150.0))
    except Exception:
        pass

    sched_hour = parse_hour(scheduled_time)
    est_duration = float(estimated_duration_min)

    # Día de la semana y mes "actuales": la predicción asume la entrega de hoy.
    today = datetime.datetime.now()
    day_of_week = today.weekday()
    month = today.month

    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
        try:
            model = joblib.load(MODEL_PATH)
            scaler = joblib.load(SCALER_PATH)
            features = np.array([[distance, est_duration, sched_hour, day_of_week, month]])
            # Se estandariza con el mismo escalador usado en el entrenamiento.
            features_scaled = scaler.transform(features)
            prediction = model.predict(features_scaled)[0]
            return max(0.0, float(prediction))  # Un retraso nunca es negativo.
        except Exception as e:
            raise ValueError(f"Error al cargar el modelo predictivo: {str(e)}")

    raise ValueError("Datos insuficientes para realizar predicción.")