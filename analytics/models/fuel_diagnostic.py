"""
DIAGNÓSTICO DE COMBUSTIBLE Y MANTENIMIENTO DE LA FLOTA
=======================================================

¿Qué hace?
    Evalúa la salud operativa de cada vehículo de la flota y genera:
        - Un puntaje de riesgo (riskScore 0-100) heurístico y basado en datos.
        - Un nivel de riesgo: CRITICO, MEDIO, BAJO o SIN_DATOS.
        - Una acción sugerida para cada vehículo.

¿Cómo se calcula el riesgo? (fórmula heurística)
    risk_score = 45% rendimiento + 20% mantenimiento + 20% desgaste + 15% antigüedad
        - rendimiento: castigo si el vehículo consume más que su referencia.
        - mantenimiento: castigo según costo acumulado y cantidad de servicios.
        - desgaste: castigo según kilometraje recorrido.
        - antigüedad: castigo según años del vehículo.

    Referencias de rendimiento (estándar industrial por tipo de vehículo):
        TRACTOCAMION: 3.8 km/L | CAMIONETA: 8.5 km/L | VAN: 7.0 km/L

IMPORTANTE: solo se evalúan vehículos con registros reales de combustible; los
que no los tienen se reportan como "SIN_DATOS" (no se inventa su rendimiento).
"""
import pandas as pd
import numpy as np
import datetime
from db.mongodb import get_dw_db


def run_fleet_diagnostics():
    """
    Calcula el diagnóstico de salud de combustible y mantenimiento de la flota
    a partir del Data Warehouse preparado. Solo los vehículos con registros
    reales de combustible son evaluados; el resto se reporta como "sin información".

    Retorna un dict:
        - vehicles: lista con el diagnóstico detallado de cada vehículo.
        - stats   : resumen (totales por nivel de riesgo, promedio de eficiencia,
                    cantidad de anómalos y vehículos sin datos).
    """
    dw = get_dw_db()
    vehicles = list(dw["DIM_VEHICULO"].find({"activo": True}))
    if not vehicles:
        return {"vehicles": [], "stats": {"total_vehicles": 0, "critical_count": 0, "warning_count": 0, "avg_efficiency": 0, "anomalous_count": 0, "without_data": 0}}

    df_vehicles = pd.DataFrame(vehicles)
    df_vehicles["id"] = df_vehicles["id"].astype(str)

    # Rendimiento real de combustible por vehículo (media de sus registros).
    efficiency_map = {}
    fuel_count_map = {}
    fuel_facts = list(dw["FACT_COMBUSTIBLE"].find({}, {"vehicle_id": 1, "fuel_efficiency": 1, "_id": 0}))
    if fuel_facts:
        df_fuel = pd.DataFrame(fuel_facts)
        df_fuel["vehicle_id"] = df_fuel["vehicle_id"].astype(str)
        avg = df_fuel.groupby("vehicle_id")["fuel_efficiency"].mean().to_dict()
        efficiency_map = {str(k): float(v) for k, v in avg.items()}
        counts = df_fuel.groupby("vehicle_id").size().to_dict()
        fuel_count_map = {str(k): int(v) for k, v in counts.items()}

    # Costo y cantidad real de mantenimientos por vehículo.
    maint_cost_map = {}
    maint_count_map = {}
    maint_facts = list(dw["FACT_MANTENIMIENTO"].find({}, {"vehicle_id": 1, "cost": 1, "_id": 0}))
    if maint_facts:
        df_maint = pd.DataFrame(maint_facts)
        df_maint["vehicle_id"] = df_maint["vehicle_id"].astype(str)
        df_maint["cost"] = df_maint["cost"].fillna(0.0).astype(float)
        costs = df_maint.groupby("vehicle_id")["cost"].sum().to_dict()
        maint_cost_map = {str(k): float(v) for k, v in costs.items()}
        counts = df_maint.groupby("vehicle_id").size().to_dict()
        maint_count_map = {str(k): int(v) for k, v in counts.items()}

    # Eficiencia de referencia por tipo de vehículo (estándar publicado de la
    # industria). Solo se usa como línea base de desviación, NUNCA como sustituto
    # de los datos propios de cada vehículo.
    reference_efficiency = {"TRACTOCAMION": 3.8, "CAMIONETA": 8.5, "VAN": 7.0}

    current_year = datetime.datetime.now().year
    diagnostic_list = []
    without_data = 0

    for _, row in df_vehicles.iterrows():
        vid = str(row["id"])
        eff = efficiency_map.get(vid)

        # Vehículo sin registros de combustible: se reporta como sin datos.
        if eff is None:
            without_data += 1
            diagnostic_list.append({
                "id": vid,
                "plate": row.get("placa", row.get("plate")),
                "label": f"{row.get('marca', row.get('brand'))} {row.get('modelo', row.get('model'))}",
                "brand": row.get("marca", row.get("brand")),
                "model": row.get("modelo", row.get("model")),
                "type": row.get("tipo", row.get("type")),
                "odometerKm": float(row.get("odometer_km", row.get("odometerKm", 0.0)) or 0.0),
                "fuelEfficiency": None,
                "groupAvgEfficiency": None,
                "deviation": None,
                "maintCost": float(maint_cost_map.get(vid, 0.0)),
                "maintCount": int(maint_count_map.get(vid, 0)),
                "ageYears": current_year - int(row.get("año", row.get("year", current_year - 5))),
                "riskScore": None,
                "riskLevel": "SIN_DATOS",
                "suggestedAction": "Sin registros de combustible para evaluar rendimiento.",
                "status": row.get("estado", row.get("status")),
            })
            continue

        vtype = row.get("tipo", row.get("type"))
        group_mean = reference_efficiency.get(vtype)
        if group_mean is None:
            group_mean = 6.0  # Valor base para tipos sin referencia publicada.
        # Desviación porcentual del rendimiento real vs la referencia del tipo.
        deviation = ((eff - group_mean) / group_mean) * 100.0

        # Factores de riesgo (heurística basada en datos reales).
        # Si el vehículo consume más que la referencia (desviación negativa),
        # el factor crece hasta 1.0 a partir de -25% de desviación.
        eff_factor = min(1.0, max(0.0, -deviation / 25.0)) if deviation < 0 else 0.0
        maint_cost = float(maint_cost_map.get(vid, 0.0))
        maint_count = int(maint_count_map.get(vid, 0))
        # Factor de mantenimiento: se satura con $15,000 de costo o 5 servicios.
        maint_factor = min(1.0, (maint_cost / 15000.0 + maint_count / 5.0) / 2.0)
        odometer = float(row.get("odometer_km", row.get("odometerKm", 0.0)) or 0.0)
        wear_factor = min(1.0, odometer / 220000.0)  # 220,000 km = desgaste total.
        age = max(0, current_year - int(row.get("año", row.get("year", current_year - 5))))
        age_factor = min(1.0, age / 12.0)  # 12 años = antigüedad total.

        # Puntaje ponderado de riesgo (0 a 100).
        risk_score = 45.0 * eff_factor + 20.0 * maint_factor + 20.0 * wear_factor + 15.0 * age_factor

        status_v = row.get("estado", row.get("status"))
        if status_v == "MAINTENANCE":
            suggested_action = "En taller correctivo. Revisión técnica en curso."
        elif risk_score >= 70.0:
            suggested_action = "CRÍTICO: Inspección urgente de motor, sistema de inyección y sensores de oxígeno."
        elif risk_score >= 45.0:
            suggested_action = "PREVENTIVO: Limpieza de filtros, afinación e inspección de bujías/inyectores."
        elif deviation < -15.0:
            suggested_action = "REVISIÓN: Rendimiento bajo. Checar presión de neumáticos y filtro de aire."
        else:
            suggested_action = "OPERACIÓN NORMAL: Parámetros de consumo y desgaste dentro de los rangos correctos."

        risk_level = "CRITICO" if risk_score >= 70.0 else ("MEDIO" if risk_score >= 45.0 else "BAJO")

        diagnostic_list.append({
            "id": vid,
            "plate": row.get("placa", row.get("plate")),
            "label": f"{row.get('marca', row.get('brand'))} {row.get('modelo', row.get('model'))}",
            "brand": row.get("marca", row.get("brand")),
            "model": row.get("modelo", row.get("model")),
            "type": vtype,
            "odometerKm": odometer,
            "fuelEfficiency": round(eff, 2),
            "groupAvgEfficiency": round(group_mean, 2),
            "deviation": round(deviation, 1),
            "maintCost": maint_cost,
            "maintCount": maint_count,
            "ageYears": age,
            "riskScore": round(risk_score, 1),
            "riskLevel": risk_level,
            "suggestedAction": suggested_action,
            "status": status_v,
        })

    # Ordena de mayor a menor riesgo (los vehículos SIN_DATOS van al final).
    diagnostic_list.sort(key=lambda x: (x["riskScore"] is None, x["riskScore"] if x["riskScore"] is not None else 0), reverse=True)

    evaluated = [x for x in diagnostic_list if x["riskScore"] is not None]
    avg_eff = float(np.mean([x["fuelEfficiency"] for x in evaluated])) if evaluated else 0.0
    stats = {
        "total_vehicles": len(diagnostic_list),
        "critical_count": sum(1 for x in evaluated if x["riskLevel"] == "CRITICO"),
        "warning_count": sum(1 for x in evaluated if x["riskLevel"] == "MEDIO"),
        "avg_efficiency": round(avg_eff, 2),
        "anomalous_count": sum(1 for x in evaluated if x["deviation"] < -15.0),
        "without_data": without_data,
    }

    return {"vehicles": diagnostic_list, "stats": stats}