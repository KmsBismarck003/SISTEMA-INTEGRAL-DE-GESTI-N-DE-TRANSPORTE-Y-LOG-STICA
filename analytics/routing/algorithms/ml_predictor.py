"""
ALGORITMO: PREDICTOR ML DE DURACIÓN DE VIAJES (Regresión Lineal)
================================================================

¿Qué hace?
    Entrena una regresión lineal (scikit-learn) para predecir la DURACIÓN REAL
    de un viaje, usando características del trayecto, del vehículo y del operador.

¿Para qué sirve?
    Alimenta el módulo de recomendación de rutas (recommender) con una estimación
    más realista de la duración, en lugar de usar solo el valor estimado.

Características usadas:
    distance, estimated_duration, hour, day_of_week, num_incidents,
    vehicle_delay_factor (retraso histórico promedio del vehículo),
    operator_delay_factor (retraso histórico promedio del operador).

Se requieren al menos 10 registros históricos para entrenar.
"""
import pandas as pd
from sklearn.linear_model import LinearRegression
from typing import Tuple, Optional

def train_linear_model(df: pd.DataFrame) -> Tuple[Optional[LinearRegression], str]:
    """
    Entrena un modelo de regresión lineal para predecir la duración del viaje.

    Parámetros:
        df: DataFrame con las columnas de características y "actual_duration".

    Retorna:
        (modelo, mensaje). Si no hay suficientes datos, modelo es None y el
        mensaje explica el motivo.
    """
    if len(df) < 10:
        return None, "Datos históricos insuficientes para entrenamiento."
    try:
        features = [
            "distance",
            "estimated_duration",
            "hour",
            "day_of_week",
            "num_incidents",
            "vehicle_delay_factor",
            "operator_delay_factor"
        ]
        X = df[features]
        y = df["actual_duration"]

        model = LinearRegression()
        model.fit(X, y)
        return model, f"Modelo ML entrenado con éxito usando {len(df)} registros."
    except Exception as e:
        return None, f"Error al entrenar modelo ML: {str(e)}"

def predict_duration(
    model: LinearRegression,
    distance: float,
    estimated_min: int,
    hour: int,
    day_of_week: int,
    num_incidents: int,
    vehicle_delay_factor: float,
    operator_delay_factor: float
) -> int:
    """
    Predice la duración de un viaje usando el modelo de regresión lineal entrenado.

    Parámetros:
        model: modelo LinearRegression ya entrenado.
        distance: distancia del trayecto (km).
        estimated_min: duración estimada (min).
        hour / day_of_week: momento programado del viaje.
        num_incidents: cantidad de incidencias esperadas.
        vehicle_delay_factor / operator_delay_factor: retrasos históricos.

    Retorna: duración predicha en minutos (entero). Si falla, devuelve la
    duración estimada como respaldo. Nunca devuelve valores absurdamente cortos
    (mínimo el 50% de la duración estimada).
    """
    try:
        X_pred = pd.DataFrame([{
            "distance": distance,
            "estimated_duration": estimated_min,
            "hour": hour,
            "day_of_week": day_of_week,
            "num_incidents": num_incidents,
            "vehicle_delay_factor": vehicle_delay_factor,
            "operator_delay_factor": operator_delay_factor
        }])
        pred = model.predict(X_pred)[0]
        # Evita valores negativos o absurdamente cortos.
        return max(int(pred), int(estimated_min * 0.5))
    except Exception:
        return estimated_min
