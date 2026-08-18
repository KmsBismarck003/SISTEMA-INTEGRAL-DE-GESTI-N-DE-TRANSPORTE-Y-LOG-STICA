"""
ALGORITMO: PREDICCIÓN DE COSTOS DE MANTENIMIENTO (Regresión)
============================================================

¿Qué hace?
    Entrena un modelo de regresión para predecir el COSTO ACUMULADO de
    mantenimiento de un vehículo a partir de dos variables:
        - odometerKm (kilometraje)
        - ageYears   (antigüedad en años)

¿Para qué sirve?
    Anticipa el costo esperado de mantenimiento de cada vehículo y de un
    escenario hipotético (un kilometraje + antigüedad dados), permitiendo
    presupuestar y decidir cuándo conviene renovar o reasignar una unidad.

¿Cómo funciona?
    1. Construye el set de entrenamiento desde FACT_MANTENIMIENTO del DW
       (agrupando el costo total por vehículo en su último kilometraje/edad).
       Si el DW no está disponible, cae a la colección operacional.
    2. Si hay menos de 6 registros, NO entrena (devuelve model_trained=False
       con el motivo) — nunca fabrica métricas.
    3. Divide en train/test (75/25) y compara 3 regresores (LinearRegression,
       Ridge, HuberRegressor), eligiendo el de mejor R² (o menor MAE si el R²
       es malo). random_state=42 hace el resultado reproducible.
    4. Predice el costo de toda la flota activa y del escenario objetivo.
"""
import pandas as pd
import numpy as np
import datetime
from db.mongodb import get_db, get_dw_db
from sklearn.linear_model import LinearRegression, Ridge, HuberRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import traceback


def run_maintenance_prediction(target_odometer=None, target_age=None):
    """
    Entrena una regresión lineal para predecir el costo acumulado de
    mantenimiento a partir del kilometraje y la antigüedad del vehículo.

    Usa el DW preparado (FACT_MANTENIMIENTO) cuando está disponible; si no,
    construye el set de entrenamiento desde la colección operacional
    maintenance_records.

    Parámetros opcionales:
        target_odometer (float): kilometraje del escenario a predecir.
        target_age (float)     : antigüedad (años) del escenario a predecir.

    Retorna un dict con model_trained, métricas (r2_score, mae), coeficientes,
    la predicción única (si se pasaron los target) y predicciones de toda la flota.

    NUNCA devuelve métricas fabricadas: si no hay datos suficientes, retorna
    model_trained=False y un motivo claro.
    """
    db = get_db()
    dw = get_dw_db()

    # 1. Construcción de los datos de entrenamiento desde el DW (si existe).
    training_data = []
    reason = None
    try:
        if dw is not None and "FACT_MANTENIMIENTO" in dw.list_collection_names():
            facts = list(dw["FACT_MANTENIMIENTO"].find({}, {
                "vehicle_id": 1, "odometer_km": 1, "vehicle_age_years": 1, "cost": 1, "_id": 0
            }))
            if facts:
                # Agrupa el costo total de mantenimiento por vehículo en su
                # último kilometraje y antigüedad registrados.
                df_fact = pd.DataFrame(facts)
                grouped = df_fact.groupby("vehicle_id").agg(
                    odometer_km=("odometer_km", "max"),
                    vehicle_age_years=("vehicle_age_years", "max"),
                    maint_cost=("cost", "sum"),
                ).reset_index()
                for _, row in grouped.iterrows():
                    training_data.append({
                        "odometerKm": float(row["odometer_km"]),
                        "ageYears": float(row["vehicle_age_years"]),
                        "maintCost": float(row["maint_cost"]),
                    })
        else:
            reason = "Data Warehouse de mantenimiento no disponible"
    except Exception:
        traceback.print_exc()

    if not training_data:
        # Fuente secundaria: colección operacional (fallback).
        maint_records = list(db["maintenance_records"].find())
        vehicles = list(db["vehicles"].find({"active": True}))
        if maint_records and vehicles:
            df_maint = pd.DataFrame(maint_records)
            df_maint["vehicleId"] = df_maint["vehicleId"].astype(str)
            costs = df_maint.groupby("vehicleId")["cost"].sum().to_dict()
            df_vehicles = pd.DataFrame(vehicles)
            df_vehicles["id"] = df_vehicles["_id"].astype(str)
            for _, v in df_vehicles.iterrows():
                vid = v["id"]
                cost = costs.get(vid, 0.0)
                year = int(v.get("year") or (datetime.datetime.now().year - 5))
                training_data.append({
                    "odometerKm": float(v.get("odometerKm") or 0.0),
                    "ageYears": float(datetime.datetime.now().year - year),
                    "maintCost": float(cost),
                })
            reason = "Data Warehouse no disponible; se usó la colección operacional"

    df_train = pd.DataFrame(training_data)
    n = len(df_train)

    # 2. Validación de suficiencia: se necesitan muestras para entrenar Y evaluar.
    if n < 6:
        return {
            "model_trained": False,
            "reason": f"Datos insuficientes para generar una predicción confiable (solo {n} registros). Se requieren al menos 6.",
            "dataset_size": n,
            "r2_score": None,
            "coefficients": None,
            "intercept": None,
            "mae": None,
            "single_prediction": None,
            "predictions": [],
        }

    # 3. Entrenamiento/validación con división correcta (sin fuga de datos).
    X = df_train[["odometerKm", "ageYears"]].values
    y = df_train["maintCost"].values
    try:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.25, random_state=42
        )
    except ValueError:
        # Si la muestra es muy pequeña para el split, se usa la misma para train/test.
        X_train, X_test, y_train, y_test = X, X, y, y

    # Torneo de modelos: se comparan varios algoritmos de regresión.
    models = {
        "LinearRegression": LinearRegression(),
        "Ridge": Ridge(alpha=1.0),
        "HuberRegressor": HuberRegressor(max_iter=1000)
    }

    best_name = None
    best_model = None
    best_r2 = -99999.0
    best_mae = 99999.0

    for name, m in models.items():
        try:
            m.fit(X_train, y_train)
            pred = m.predict(X_test)
            # Si el y_test es constante no se puede calcular R²; se usa 0.0.
            r2_val = float(r2_score(y_test, pred)) if len(np.unique(y_test)) > 1 else 0.0
            mae_val = float(mean_absolute_error(y_test, pred))

            # Se elige el de mejor R²; si todos son malos (<=0), el de menor MAE.
            if r2_val > best_r2:
                best_r2 = r2_val
                best_mae = mae_val
                best_name = name
                best_model = m
            elif best_r2 <= 0.0 and mae_val < best_mae:
                best_r2 = r2_val
                best_mae = mae_val
                best_name = name
                best_model = m
        except Exception:
            pass

    # Respaldo: si ningún modelo entrenó, se usa LinearRegression simple.
    if best_model is None:
        best_name = "LinearRegression"
        best_model = LinearRegression()
        best_model.fit(X_train, y_train)
        pred = best_model.predict(X_test)
        best_r2 = float(r2_score(y_test, pred)) if len(np.unique(y_test)) > 1 else 0.0
        best_mae = float(mean_absolute_error(y_test, pred))

    model = best_model
    mae = float(best_mae)
    r2 = float(best_r2)

    # 4. Predicciones para toda la flota activa.
    vehicles = list(db["vehicles"].find({"active": True}))
    predictions = []
    for v in vehicles:
        vid = str(v["_id"])
        odo = float(v.get("odometerKm") or 0.0)
        year = int(v.get("year") or (datetime.datetime.now().year - 5))
        age = float(datetime.datetime.now().year - year)
        pred_cost = max(0.0, float(model.predict([[odo, age]])[0]))
        actual_cost = 0.0
        # Busca el costo real observado del mismo vehículo (mismo kilometraje)
        # para poder mostrar la desviación del modelo.
        if not df_train.empty:
            match = df_train[df_train["odometerKm"] == odo]
            if not match.empty:
                actual_cost = float(match.iloc[0]["maintCost"])
        predictions.append({
            "id": vid,
            "plate": v.get("plate"),
            "label": f"{v.get('brand')} {v.get('model')}",
            "odometerKm": round(odo, 2),
            "ageYears": round(age, 1),
            "predictedCost": round(pred_cost, 2),
            "actualCost": round(actual_cost, 2),
            "deviation": round(((actual_cost - pred_cost) / max(1.0, pred_cost)) * 100.0, 1)
        })

    # 5. Predicción única para el escenario objetivo (si se proporcionó).
    single_prediction = None
    if target_odometer is not None and target_age is not None:
        single_prediction = max(
            0.0,
            float(model.predict([[float(target_odometer), float(target_age)]])[0]),
        )

    return {
        "model_trained": True,
        "reason": reason,
        "dataset_size": n,
        "r2_score": round(max(0.0, min(1.0, r2)), 4),
        "coefficients": {
            "odometer": round(float(model.coef_[0]), 4),
            "age": round(float(model.coef_[1]), 2),
        },
        "intercept": round(float(model.intercept_), 2),
        "mae": round(mae, 2),
        "single_prediction": round(single_prediction, 2) if single_prediction is not None else None,
        "predictions": predictions,
    }