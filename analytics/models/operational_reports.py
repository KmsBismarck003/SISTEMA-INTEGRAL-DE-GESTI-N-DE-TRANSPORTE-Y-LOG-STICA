"""
REPORTES OPERATIVOS (26 métricas de negocio + filtros)
======================================================

¿Qué hace?
    Calcula 26 métricas clave de la operación de entregas (viajes, combustible,
    mantenimiento, incidencias, operadores, rutas, retrasos, tipos de servicio)
    cruzando las tablas de hechos y dimensiones del Data Warehouse (sig_log_dw).

¿Para qué sirve?
    Es la fuente de datos de los tableros/gráficas del frontend. Cada métrica
    retorna listas de diccionarios listas para serializar a JSON.

¿Filtros disponibles? (combinables entre sí)
    year, month, plant (sucursal), vehicle_id, operator_id, route_id, status,
    incident (SI/NO). Se aplican sobre las consultas a las tablas de hechos.

IMPORTANTE: todos los valores numpy se sanean a tipos nativos de Python
(sanitize_numpy) para que la respuesta sea JSON puro y sin errores de
serialización.
"""
import pandas as pd
import numpy as np
import datetime
from db.mongodb import get_dw_db, get_db

def _parse_date(value):
    """Parsea robustamente una fecha desde str o datetime.
    Devuelve un objeto datetime, o None si no se puede interpretar."""
    if isinstance(value, datetime.datetime):
        return value
    if isinstance(value, datetime.date):
        return datetime.datetime(value.year, value.month, value.day)
    if value is None:
        return None
    try:
        text = str(value)
        if "T" in text:
            text = text.split("T")[0]
        if text.endswith("Z") or "+" in text:
            text = text[:10]
        return datetime.datetime.strptime(text, "%Y-%m-%d")
    except Exception:
        return None

def sanitize_numpy(data):
    """Convierte recursivamente tipos numpy (int, float, ndarray) a tipos
    nativos de Python para poder serializar la respuesta a JSON sin errores."""
    if isinstance(data, dict):
        return {k: sanitize_numpy(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_numpy(v) for v in data]
    elif isinstance(data, np.integer):
        return int(data)
    elif isinstance(data, np.floating):
        return float(data)
    elif isinstance(data, np.ndarray):
        return sanitize_numpy(data.tolist())
    else:
        return data

def run_operational_reports(filters=None):
    """
    Calcula las 26 métricas operativas y las opciones de filtro disponibles
    desde el Data Warehouse sig_log_dw.

    Parámetros:
        filters (dict, opcional): filtros combinables. Claves válidas:
            year, month, plant, vehicle_id, operator_id, route_id, status, incident.

    Retorna: un dict con una clave por métrica (p. ej. trips_by_month,
    consumption_by_vehicle, delay_causes_ranking...) y la clave filter_options
    con las opciones válidas para el frontend.
    """
    if filters is None:
        filters = {}

    dw = get_dw_db()
    op_db = get_db() # Respaldo operacional para incidencias detalladas.

    # 1. Carga de dimensiones (catálogos de referencia del modelo estrella).
    vehicles = list(dw["DIM_VEHICULO"].find())
    operators = list(dw["DIM_OPERADOR"].find())
    routes = list(dw["DIM_RUTA"].find())
    dates = list(dw["DIM_FECHA"].find())
    statuses = list(dw["DIM_ESTADO"].find())
    delay_causes = list(dw["DIM_CAUSA_RETRASO"].find())

    df_dim_veh = pd.DataFrame(vehicles) if vehicles else pd.DataFrame(columns=["id", "placa", "marca", "modelo", "tipo", "branch", "capacity_kg"])
    df_dim_op = pd.DataFrame(operators) if operators else pd.DataFrame(columns=["id", "name", "license_number", "branch"])
    df_dim_rt = pd.DataFrame(routes) if routes else pd.DataFrame(columns=["id", "name", "origin", "destination", "distance_km", "estimated_duration_min"])
    df_dim_dt = pd.DataFrame(dates) if dates else pd.DataFrame(columns=["fecha_key", "anio", "mes", "dia_semana", "nombre_dia", "nombre_mes"])
    df_dim_st = pd.DataFrame(statuses) if statuses else pd.DataFrame(columns=["estado_id", "estado"])
    df_dim_dc = pd.DataFrame(delay_causes) if delay_causes else pd.DataFrame(columns=["causa_id", "causa"])

    # Make sure string columns are strings and ids are clean
    for df in [df_dim_veh, df_dim_op, df_dim_rt]:
        if not df.empty and "id" in df.columns:
            df["id"] = df["id"].astype(str)

    # 2. Extracción de los filtros recibidos (los que vengan en None se ignoran).
    f_year = filters.get("year")
    f_month = filters.get("month")
    f_plant = filters.get("plant")
    f_vehicle_id = filters.get("vehicle_id")
    f_operator_id = filters.get("operator_id")
    f_route_id = filters.get("route_id")
    f_status = filters.get("status")
    f_incident = filters.get("incident")

    # 3. Determinar las claves de fecha (fecha_key) que coinciden con año/mes.
    #    Esto permite filtrar las tablas de hechos por la dimensión de tiempo.
    fecha_keys = None
    if f_year is not None or f_month is not None:
        df_dt_filtered = df_dim_dt.copy()
        if f_year is not None:
            df_dt_filtered = df_dt_filtered[df_dt_filtered["anio"] == int(f_year)]
        if f_month is not None:
            df_dt_filtered = df_dt_filtered[df_dt_filtered["mes"] == int(f_month)]
        fecha_keys = df_dt_filtered["fecha_key"].tolist()
        if not fecha_keys:
            fecha_keys = [-1] # Match nothing if no dates exist

    # 4. Determinar vehículos y operadores permitidos según la planta (sucursal).
    allowed_vehicles = None
    allowed_operators = None
    if f_plant:
        if not df_dim_veh.empty:
            allowed_vehicles = df_dim_veh[df_dim_veh["branch"] == f_plant]["id"].tolist()
        else:
            allowed_vehicles = []
        if not df_dim_op.empty:
            allowed_operators = df_dim_op[df_dim_op["branch"] == f_plant]["id"].tolist()
        else:
            allowed_operators = []

    # Intersección con los filtros específicos de vehículo / operador.
    if f_vehicle_id:
        v_str = str(f_vehicle_id)
        if allowed_vehicles is not None:
            allowed_vehicles = [v for v in allowed_vehicles if v == v_str]
        else:
            allowed_vehicles = [v_str]

    if f_operator_id:
        op_str = str(f_operator_id)
        if allowed_operators is not None:
            allowed_operators = [o for o in allowed_operators if o == op_str]
        else:
            allowed_operators = [op_str]

    # Búsqueda de ids de estado según el nombre del estado.
    allowed_status_ids = None
    if f_status:
        st_match = df_dim_st[df_dim_st["estado"] == f_status]
        if not st_match.empty:
            allowed_status_ids = st_match["estado_id"].tolist()
        else:
            allowed_status_ids = [-1]

    # 5. Consulta a las tablas de hechos.
    #    Se construye la query de entregas combinando todos los filtros activos.
    query_entrega = {}
    if fecha_keys is not None:
        query_entrega["fecha_key"] = {"$in": fecha_keys}
    if allowed_vehicles is not None:
        query_entrega["vehicle_id"] = {"$in": allowed_vehicles}
    if allowed_operators is not None:
        query_entrega["operador_id"] = {"$in": allowed_operators}
    if f_route_id:
        query_entrega["ruta_id"] = str(f_route_id)
    if allowed_status_ids is not None:
        query_entrega["estado_id"] = {"$in": allowed_status_ids}

    fact_entregas = list(dw["FACT_ENTREGA"].find(query_entrega))
    df_entrega = pd.DataFrame(fact_entregas) if fact_entregas else pd.DataFrame(columns=[
        "delivery_id", "fecha_key", "hora_key", "vehicle_id", "operador_id", "cliente_id", "ruta_id",
        "estado_id", "causa_id", "distance_km", "estimated_duration_min", "actual_duration_min",
        "delay_min", "cargo_weight_kg", "cargo_quantity", "has_incident", "num_incidents",
        "cargo_type", "scheduled_hour", "day_of_week", "month"
    ])

    # Filtro de incidencias sobre las entregas (SI = con incidente, NO = sin).
    if f_incident and not df_entrega.empty:
        if f_incident == "SI":
            df_entrega = df_entrega[df_entrega["has_incident"] == True]
        elif f_incident == "NO":
            df_entrega = df_entrega[df_entrega["has_incident"] == False]

    # Consulta de combustible (solo registros aprobados).
    query_fuel = {"status": "APPROVED"}
    if fecha_keys is not None:
        query_fuel["fecha_key"] = {"$in": fecha_keys}
    if allowed_vehicles is not None:
        query_fuel["vehicle_id"] = {"$in": allowed_vehicles}
    if allowed_operators is not None:
        query_fuel["operador_id"] = {"$in": allowed_operators}

    fact_fuel = list(dw["FACT_COMBUSTIBLE"].find(query_fuel))
    df_fuel = pd.DataFrame(fact_fuel) if fact_fuel else pd.DataFrame(columns=[
        "fuel_id", "fecha_key", "vehicle_id", "operador_id", "ruta_id", "liters", "cost", "odometer_km", "fuel_efficiency"
    ])

    # Consulta de mantenimiento (solo registros completados).
    query_maint = {"status": "COMPLETED"}
    if fecha_keys is not None:
        query_maint["fecha_key"] = {"$in": fecha_keys}
    if allowed_vehicles is not None:
        query_maint["vehicle_id"] = {"$in": allowed_vehicles}

    fact_maint = list(dw["FACT_MANTENIMIENTO"].find(query_maint))
    df_maint = pd.DataFrame(fact_maint) if fact_maint else pd.DataFrame(columns=[
        "maint_id", "fecha_key", "vehicle_id", "tipo", "description", "cost", "odometer_km", "vehicle_age_years"
    ])

    # Limpieza de ids dentro de los hechos (todos a str para cruces consistentes).
    for df in [df_entrega, df_fuel, df_maint]:
        if not df.empty:
            for col in ["vehicle_id", "operador_id", "ruta_id", "cliente_id"]:
                if col in df.columns:
                    df[col] = df[col].astype(str)

    # Columnas auxiliares de fecha (date_str, year_month, month_name) usando DIM_FECHA.
    if not df_dim_dt.empty:
        date_map = df_dim_dt.set_index("fecha_key")["fecha"].to_dict()
        year_month_map = df_dim_dt.set_index("fecha_key").apply(lambda r: f"{r['anio']}-{str(r['mes']).zfill(2)}", axis=1).to_dict()
        month_name_map = df_dim_dt.set_index("fecha_key")["nombre_mes"].to_dict()
        
        for df in [df_entrega, df_fuel, df_maint]:
            if not df.empty and "fecha_key" in df.columns:
                df["date_str"] = df["fecha_key"].map(date_map)
                df["year_month"] = df["fecha_key"].map(year_month_map)
                df["month_name"] = df["fecha_key"].map(month_name_map)
    else:
        for df in [df_entrega, df_fuel, df_maint]:
            df["date_str"] = None
            df["year_month"] = "N/A"
            df["month_name"] = "N/A"

    # Mapas de nombres (vehículo, operador, ruta) para humanizar las métricas.
    veh_label_map = {}
    veh_plate_map = {}
    veh_type_map = {}
    if not df_dim_veh.empty:
        veh_label_map = df_dim_veh.set_index("id").apply(lambda r: f"{r['marca']} {r['modelo']}", axis=1).to_dict()
        veh_plate_map = df_dim_veh.set_index("id")["placa"].to_dict()
        veh_type_map = df_dim_veh.set_index("id")["tipo"].to_dict()

    op_name_map = {}
    if not df_dim_op.empty:
        op_name_map = df_dim_op.set_index("id")["name"].to_dict()

    route_name_map = {}
    if not df_dim_rt.empty:
        route_name_map = df_dim_rt.set_index("id")["name"].to_dict()

    # --- CÁLCULOS DE LAS MÉTRICAS (una sección por métrica) ---

    # 1. Viajes por mes
    trips_by_month_list = []
    if not df_entrega.empty:
        trips_month = df_entrega.groupby("year_month").size().reset_index(name="count")
        trips_month = trips_month.sort_values("year_month")
        trips_by_month_list = trips_month.to_dict(orient="records")

    # 2. Viajes por planta (sucursal)
    trips_by_plant_list = []
    if not df_entrega.empty:
        df_ent_veh = df_entrega.copy()
        df_ent_veh["plant"] = df_ent_veh["vehicle_id"].map(df_dim_veh.set_index("id")["branch"].to_dict() if not df_dim_veh.empty else {})
        df_ent_veh["plant"] = df_ent_veh["plant"].fillna("No Asignada")
        plant_trips = df_ent_veh.groupby("plant").size().reset_index(name="count")
        plant_trips = plant_trips.sort_values("count", ascending=False).head(10)
        trips_by_plant_list = plant_trips.to_dict(orient="records")

    # 3. Viajes por día de la semana
    trips_by_day_list = []
    if not df_entrega.empty:
        day_names_es = {1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes", 6: "Sábado", 7: "Domingo"}
        day_trips = df_entrega.groupby("day_of_week").size().reset_index(name="count")
        day_trips["name"] = day_trips["day_of_week"].map(day_names_es)
        day_trips = day_trips.sort_values("day_of_week")
        trips_by_day_list = day_trips[["name", "count"]].to_dict(orient="records")

    # 4. Actividad por hora
    activity_by_hour_list = []
    if not df_entrega.empty:
        hour_trips = df_entrega.groupby("scheduled_hour").size().reset_index(name="count")
        hour_trips = hour_trips.sort_values("scheduled_hour")
        activity_by_hour_list = hour_trips.to_dict(orient="records")

    # 5. Gasto de combustible por mes
    fuel_spend_by_month_list = []
    if not df_fuel.empty:
        fuel_month = df_fuel.groupby("year_month")["cost"].sum().reset_index(name="cost")
        fuel_month = fuel_month.sort_values("year_month")
        fuel_spend_by_month_list = fuel_month.to_dict(orient="records")

    # 6. Consumo por vehículo (litros totales)
    consumption_by_vehicle_list = []
    if not df_fuel.empty:
        fuel_veh = df_fuel.groupby("vehicle_id")["liters"].sum().reset_index(name="liters")
        fuel_veh["name"] = fuel_veh["vehicle_id"].map(veh_label_map)
        fuel_veh["plate"] = fuel_veh["vehicle_id"].map(veh_plate_map)
        fuel_veh = fuel_veh.sort_values("liters", ascending=False).head(10)
        consumption_by_vehicle_list = fuel_veh.to_dict(orient="records")

    # 7. Costo de combustible por vehículo
    fuel_cost_by_vehicle_list = []
    if not df_fuel.empty:
        cost_veh = df_fuel.groupby("vehicle_id")["cost"].sum().reset_index(name="cost")
        cost_veh["name"] = cost_veh["vehicle_id"].map(veh_label_map)
        cost_veh["plate"] = cost_veh["vehicle_id"].map(veh_plate_map)
        cost_veh = cost_veh.sort_values("cost", ascending=False).head(10)
        fuel_cost_by_vehicle_list = cost_veh.to_dict(orient="records")

    # 8. Rendimiento de combustible (eficiencia)
    fuel_efficiency_list = []
    if not df_fuel.empty:
        eff_veh = df_fuel.groupby("vehicle_id")["fuel_efficiency"].mean().reset_index(name="avg_efficiency")
        eff_veh["name"] = eff_veh["vehicle_id"].map(veh_label_map)
        eff_veh["plate"] = eff_veh["vehicle_id"].map(veh_plate_map)
        eff_veh = eff_veh.sort_values("avg_efficiency") # Menor eficiencia primero para detectar mal rendimiento
        fuel_efficiency_list = eff_veh.to_dict(orient="records")

    # 9. Detección de consumo anormal (desviación < -15% vs línea base por tipo)
    #    Líneas base estándar: TRACTOCAMION: 3.8, CAMIONETA: 8.5, VAN: 7.0
    abnormal_consumption_list = []
    if not df_fuel.empty:
        eff_veh_abn = df_fuel.groupby("vehicle_id")["fuel_efficiency"].mean().reset_index(name="avg_efficiency")
        eff_veh_abn["name"] = eff_veh_abn["vehicle_id"].map(veh_label_map)
        eff_veh_abn["plate"] = eff_veh_abn["vehicle_id"].map(veh_plate_map)
        eff_veh_abn["type"] = eff_veh_abn["vehicle_id"].map(veh_type_map)
        
        baselines = {"TRACTOCAMION": 3.8, "CAMIONETA": 8.5, "VAN": 7.0}
        
        abnormals = []
        for _, row in eff_veh_abn.iterrows():
            vtype = row["type"]
            base = baselines.get(vtype, 6.0)
            avg_eff = row["avg_efficiency"]
            deviation = ((avg_eff - base) / base) * 100.0
            if deviation < -15.0: # Consume más del 15% que la referencia del tipo
                abnormals.append({
                    "vehicle_id": row["vehicle_id"],
                    "name": row["name"],
                    "plate": row["plate"],
                    "type": vtype,
                    "avg_efficiency": round(avg_eff, 2),
                    "baseline": base,
                    "deviation": round(deviation, 1),
                    "label": "Consumo superior al promedio"
                })
        abnormal_consumption_list = sorted(abnormals, key=lambda x: x["deviation"])

    # 10. Vehículos con más fallas (definidas por mantenimientos correctivos)
    failures_by_vehicle_list = []
    if not df_maint.empty:
        df_corr = df_maint[df_maint["tipo"] == "CORRECTIVE"]
        if not df_corr.empty:
            fail_veh = df_corr.groupby("vehicle_id").size().reset_index(name="failures")
            fail_veh["name"] = fail_veh["vehicle_id"].map(veh_label_map)
            fail_veh["plate"] = fail_veh["vehicle_id"].map(veh_plate_map)
            fail_veh = fail_veh.sort_values("failures", ascending=False).head(10)
            failures_by_vehicle_list = fail_veh.to_dict(orient="records")

    # 11. Principales causas de fallas
    failure_causes_list = []
    if not df_maint.empty:
        df_corr = df_maint[df_maint["tipo"] == "CORRECTIVE"]
        if not df_corr.empty:
            def categorize_desc(desc):
                d = str(desc).lower()
                if "llanta" in d or "neumatic" in d or "ponch" in d:
                    return "Llantas / Neumáticos"
                elif "motor" in d or "aceite" in d or "filtro" in d or "inyecc" in d:
                    return "Motor / Lubricación"
                elif "freno" in d or "balata" in d:
                    return "Sistema de Frenos"
                elif "transmision" in d or "caja" in d or "clutch" in d or "embrague" in d:
                    return "Transmisión / Clutch"
                elif "electr" in d or "bater" in d or "alterna" in d or "foco" in d:
                    return "Sistema Eléctrico"
                elif "suspens" in d or "amortig" in d:
                    return "Suspensión / Dirección"
                else:
                    return "Otros / No detallado"
            
            df_corr["category"] = df_corr["description"].apply(categorize_desc)
            fail_causes = df_corr.groupby("category").size().reset_index(name="count")
            fail_causes = fail_causes.sort_values("count", ascending=False)
            failure_causes_list = fail_causes.to_dict(orient="records")

    # 12. Mantenimiento por vehículo (frecuencia y costo)
    maintenance_by_vehicle_list = []
    if not df_maint.empty:
        maint_veh = df_maint.groupby("vehicle_id").agg(
            count=("maint_id", "count"),
            cost=("cost", "sum")
        ).reset_index()
        maint_veh["name"] = maint_veh["vehicle_id"].map(veh_label_map)
        maint_veh["plate"] = maint_veh["vehicle_id"].map(veh_plate_map)
        maint_veh = maint_veh.sort_values("count", ascending=False).head(10)
        maintenance_by_vehicle_list = maint_veh.to_dict(orient="records")

    # 13. Costo de mantenimiento por vehículo
    maint_cost_by_vehicle_list = []
    if not df_maint.empty:
        mcost_veh = df_maint.groupby("vehicle_id")["cost"].sum().reset_index(name="cost")
        mcost_veh["name"] = mcost_veh["vehicle_id"].map(veh_label_map)
        mcost_veh["plate"] = mcost_veh["vehicle_id"].map(veh_plate_map)
        mcost_veh = mcost_veh.sort_values("cost", ascending=False).head(10)
        maint_cost_by_vehicle_list = mcost_veh.to_dict(orient="records")

    # 14. Costo operativo por vehículo (combustible + mantenimiento)
    operative_cost_by_vehicle_list = []
    # Combina ambas tablas de costos (combustible y mantenimiento).
    fuel_costs = df_fuel.groupby("vehicle_id")["cost"].sum().to_dict() if not df_fuel.empty else {}
    maint_costs = df_maint.groupby("vehicle_id")["cost"].sum().to_dict() if not df_maint.empty else {}
    
    unique_vids = set(list(fuel_costs.keys()) + list(maint_costs.keys()))
    if unique_vids:
        op_costs = []
        for vid in unique_vids:
            fc = fuel_costs.get(vid, 0.0)
            mc = maint_costs.get(vid, 0.0)
            total = fc + mc
            op_costs.append({
                "vehicle_id": vid,
                "name": veh_label_map.get(vid, "Vehículo Desconocido"),
                "plate": veh_plate_map.get(vid, "N/A"),
                "fuel_cost": fc,
                "maint_cost": mc,
                "total_cost": total,
                "formula": "Costo Operativo = Costo Combustible + Costo Mantenimiento"
            })
        operative_cost_by_vehicle_list = sorted(op_costs, key=lambda x: x["total_cost"], reverse=True)[:10]

    # 15. Incidencias más frecuentes (Ranking)
    # La tabla de hechos del DW solo guarda has_incident/num_incidents (no el
    # detalle de cada incidente). Por eso se consulta la colección operacional
    # 'deliveries' de sig_log, aplicando los mismos filtros de la petición.
    incidents_frequent_list = []
    incident_details = []
    op_filter = {}
    if f_vehicle_id:
        op_filter["vehicleId"] = str(f_vehicle_id)
    if f_operator_id:
        op_filter["operatorId"] = str(f_operator_id)
    if f_route_id:
        op_filter["routeId"] = str(f_route_id)
    if f_status:
        op_filter["status"] = f_status
    if f_plant:
        # Filtro por planta: restringe a los vehículos de esa sucursal.
        v_ids = df_dim_veh[df_dim_veh["branch"] == f_plant]["id"].tolist()
        op_filter["vehicleId"] = {"$in": v_ids}

    # Obtiene las incidencias directamente de las entregas operacionales.
    op_deliveries = list(op_db["deliveries"].find(op_filter, {"incidents": 1, "date": 1, "vehicleId": 1, "routeId": 1, "_id": 0}))
    
    # Contadores de incidencias por tipo, mes, vehículo y ruta.
    incident_types = {}
    incident_months = {}
    incident_vehicles = {}
    incident_routes = {}
    
    for d in op_deliveries:
        inc_list = d.get("incidents")
        if not inc_list:
            continue
        
        # Parsea la fecha para el filtrado por mes.
        d_date = _parse_date(d.get("date"))
        if not d_date:
            continue

        # Verificación de los filtros de año / mes.
        if f_year and d_date.year != int(f_year):
            continue
        if f_month and d_date.month != int(f_month):
            continue
            
        y_m = f"{d_date.year}-{str(d_date.month).zfill(2)}"
        vid = str(d.get("vehicleId"))
        rid = str(d.get("routeId"))
        
        for inc in inc_list:
            itype = inc.get("type", "OTRO").replace("_", " ").upper()
            incident_types[itype] = incident_types.get(itype, 0) + 1
            incident_months[y_m] = incident_months.get(y_m, 0) + 1
            incident_vehicles[vid] = incident_vehicles.get(vid, 0) + 1
            incident_routes[rid] = incident_routes.get(rid, 0) + 1

    if incident_types:
        incidents_frequent_list = sorted([{"type": k, "count": v} for k, v in incident_types.items()], key=lambda x: x["count"], reverse=True)

    # 16. Incidencias por mes
    incidents_by_month_list = sorted([{"year_month": k, "count": v} for k, v in incident_months.items()], key=lambda x: x["year_month"])

    # 17. Incidencias por vehículo
    incidents_by_vehicle_list = []
    if incident_vehicles:
        inc_veh = [{"vehicle_id": k, "name": veh_label_map.get(k, "Vehículo Desconocido"), "plate": veh_plate_map.get(k, "N/A"), "count": v} for k, v in incident_vehicles.items()]
        incidents_by_vehicle_list = sorted(inc_veh, key=lambda x: x["count"], reverse=True)[:10]

    # 18. Incidencias por ruta
    incidents_by_route_list = []
    if incident_routes:
        inc_rt = [{"route_id": k, "name": route_name_map.get(k, "Ruta Desconocida"), "count": v} for k, v in incident_routes.items()]
        incidents_by_route_list = sorted(inc_rt, key=lambda x: x["count"], reverse=True)[:10]

    # 19. Operadores con más viajes (todos los estados)
    operators_trips_list = []
    if not df_entrega.empty:
        op_trips = df_entrega.groupby("operador_id").size().reset_index(name="trips")
        op_trips["name"] = op_trips["operador_id"].map(op_name_map)
        op_trips = op_trips.sort_values("trips", ascending=False)
        operators_trips_list = op_trips.to_dict(orient="records")

    # 20. Operadores con más entregas (solo cerradas: ENTREGADO/COMPLETADO)
    operators_deliveries_list = []
    if not df_entrega.empty:
        df_comp = df_entrega[df_entrega["estado_id"].isin([4, 5])] # 4: ENTREGADO, 5: COMPLETADO
        if not df_comp.empty:
            op_dels = df_comp.groupby("operador_id").size().reset_index(name="deliveries")
            op_dels["name"] = op_dels["operador_id"].map(op_name_map)
            op_dels = op_dels.sort_values("deliveries", ascending=False)
            operators_deliveries_list = op_dels.to_dict(orient="records")

    # 21. Rutas más utilizadas (Ranking)
    routes_trips_list = []
    if not df_entrega.empty:
        rt_trips = df_entrega.groupby("ruta_id").size().reset_index(name="trips")
        rt_trips["name"] = rt_trips["ruta_id"].map(route_name_map)
        rt_trips = rt_trips.sort_values("trips", ascending=False).head(10)
        routes_trips_list = rt_trips.to_dict(orient="records")

    # 22. Rutas con más retrasos
    routes_delays_list = []
    if not df_entrega.empty:
        df_comp = df_entrega[df_entrega["estado_id"].isin([4, 5])] # Solo cerradas
        if not df_comp.empty:
            rt_delays = df_comp.groupby("ruta_id")["delay_min"].mean().reset_index(name="avg_delay_min")
            rt_delays["name"] = rt_delays["ruta_id"].map(route_name_map)
            rt_delays = rt_delays.sort_values("avg_delay_min", ascending=False).head(10)
            routes_delays_list = rt_delays.to_dict(orient="records")

    # 23. Rutas con mayor duración promedio
    routes_duration_list = []
    if not df_entrega.empty:
        df_comp = df_entrega[df_entrega["estado_id"].isin([4, 5])] # Solo cerradas
        if not df_comp.empty:
            df_comp_dur = df_comp.dropna(subset=["actual_duration_min"])
            if not df_comp_dur.empty:
                rt_dur = df_comp_dur.groupby("ruta_id")["actual_duration_min"].mean().reset_index(name="avg_duration_min")
                rt_dur["name"] = rt_dur["ruta_id"].map(route_name_map)
                rt_dur = rt_dur.sort_values("avg_duration_min", ascending=False).head(10)
                routes_duration_list = rt_dur.to_dict(orient="records")

    # 24. Entregas por mes (equivalente a viajes por mes)
    deliveries_by_month_list = trips_by_month_list

    # 25. Entregas completadas vs incidencias
    completed_vs_incidents = {"completed": 0, "incidents": 0}
    if not df_entrega.empty:
        completed_vs_incidents["completed"] = int(df_entrega[df_entrega["estado_id"].isin([4, 5])].shape[0])
        completed_vs_incidents["incidents"] = int(df_entrega[df_entrega["has_incident"] == True].shape[0])

    # 26. Entregas retrasadas vs a tiempo
    delayed_deliveries = {"delayed": 0, "on_time": 0}
    if not df_entrega.empty:
        df_comp = df_entrega[df_entrega["estado_id"].isin([4, 5])]
        if not df_comp.empty:
            delayed_deliveries["delayed"] = int(df_comp[df_comp["delay_min"] > 0.0].shape[0])
            delayed_deliveries["on_time"] = int(df_comp[df_comp["delay_min"] <= 0.0].shape[0])

    # 27. Tipo de servicio / carga con mayor demanda
    # El cargo_type (pallet, boxes, bulk, fragile, refrigerated, liquid, loose)
    # identifica el tipo de servicio solicitado por los clientes.
    service_type_demand_list = []
    if not df_entrega.empty and "cargo_type" in df_entrega.columns:
        st_demand = df_entrega.groupby("cargo_type").size().reset_index(name="count")
        st_demand["cargo_type"] = st_demand["cargo_type"].fillna("NO_ESPECIFICADO")
        st_demand = st_demand.sort_values("count", ascending=False)
        service_type_demand_list = st_demand.to_dict(orient="records")

    # 28. Ranking de causas principales de retrasos
    # Agrupa las entregas cerradas con retraso positivo por la dimensión de
    # causa de retraso, para que el negocio ataque la fuente más frecuente.
    delay_causes_ranking_list = []
    cause_name_map = {}
    if not df_dim_dc.empty:
        cause_name_map = df_dim_dc.set_index("causa_id")["causa"].to_dict()
    if not df_entrega.empty:
        df_delayed = df_entrega[df_entrega["delay_min"] > 0.0]
        if not df_delayed.empty and "causa_id" in df_delayed.columns:
            dc_rank = df_delayed.groupby("causa_id").size().reset_index(name="count")
            dc_rank["causa"] = dc_rank["causa_id"].map(cause_name_map).fillna("OTRO")
            dc_rank = dc_rank.sort_values("count", ascending=False)
            delay_causes_ranking_list = dc_rank.to_dict(orient="records")

    # 29. Costo de combustible por ruta
    # Compara costos de combustible entre rutas. Los registros de combustible
    # se atribuyen a una ruta en tiempo de ETL (la entrega más cercana del mismo
    # vehículo); los no atribuidos se excluyen aquí pero sí cuentan en los
    # totales por vehículo y por período.
    fuel_cost_by_route_list = []
    if not df_fuel.empty and "ruta_id" in df_fuel.columns:
        df_fuel_rt = df_fuel.dropna(subset=["ruta_id"])
        if not df_fuel_rt.empty:
            fc_route = df_fuel_rt.groupby("ruta_id").agg(
                cost=("cost", "sum"),
                liters=("liters", "sum"),
                records=("fuel_id", "count")
            ).reset_index()
            fc_route["name"] = fc_route["ruta_id"].map(route_name_map)
            fc_route = fc_route.sort_values("cost", ascending=False).head(10)
            fuel_cost_by_route_list = fc_route.to_dict(orient="records")

    # 30. Recopila las opciones únicas de filtro para la interfaz (UI).
    filter_options = {
        "years": sorted(list(df_dim_dt["anio"].dropna().unique())) if not df_dim_dt.empty else [2026],
        "months": sorted(list(df_dim_dt["mes"].dropna().unique())) if not df_dim_dt.empty else list(range(1, 13)),
        "plants": sorted(list(df_dim_veh["branch"].dropna().unique())) if not df_dim_veh.empty else [],
        "vehicles": [{"id": v["id"], "name": f"{v['marca']} {v['modelo']} ({v['placa']})"} for _, v in df_dim_veh.iterrows()] if not df_dim_veh.empty else [],
        "operators": [{"id": o["id"], "name": o["name"]} for _, o in df_dim_op.iterrows()] if not df_dim_op.empty else [],
        "routes": [{"id": r["id"], "name": r["name"]} for _, r in df_dim_rt.iterrows()] if not df_dim_rt.empty else [],
        "statuses": sorted(list(df_dim_st["estado"].unique())) if not df_dim_st.empty else [],
        "incidents": ["SI", "NO"]
    }

    # Formatea las opciones de mes con sus nombres en español.
    month_names_es = {1: "Enero", 2: "Febrero", 3: "Marzo", 4: "Abril", 5: "Mayo", 6: "Junio", 7: "Julio", 8: "Agosto", 9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre"}
    filter_options["months"] = [{"value": m, "name": month_names_es.get(m, str(m))} for m in filter_options["months"]]

    result = {
        "trips_by_month": trips_by_month_list,
        "trips_by_plant": trips_by_plant_list,
        "trips_by_day_of_week": trips_by_day_list,
        "trips_by_hour": activity_by_hour_list,
        "fuel_spent_by_month": fuel_spend_by_month_list,
        "consumption_by_vehicle": consumption_by_vehicle_list,
        "fuel_cost_by_vehicle": fuel_cost_by_vehicle_list,
        "fuel_efficiency": fuel_efficiency_list,
        "abnormal_consumption": abnormal_consumption_list,
        "failures_by_vehicle": failures_by_vehicle_list,
        "failure_causes": failure_causes_list,
        "maintenance_by_vehicle": maintenance_by_vehicle_list,
        "maint_cost_by_vehicle": maint_cost_by_vehicle_list,
        "operative_cost_by_vehicle": operative_cost_by_vehicle_list,
        "incidents_frequent": incidents_frequent_list,
        "incidents_by_month": incidents_by_month_list,
        "incidents_by_vehicle": incidents_by_vehicle_list,
        "incidents_by_route": incidents_by_route_list,
        "operators_trips": operators_trips_list,
        "operators_deliveries": operators_deliveries_list,
        "routes_trips": routes_trips_list,
        "routes_delays": routes_delays_list,
        "routes_duration": routes_duration_list,
        "deliveries_by_month": deliveries_by_month_list,
        "completed_vs_incidents": completed_vs_incidents,
        "delayed_deliveries": delayed_deliveries,
        "service_type_demand": service_type_demand_list,
        "delay_causes_ranking": delay_causes_ranking_list,
        "fuel_cost_by_route": fuel_cost_by_route_list,
        "filter_options": filter_options
    }
    return sanitize_numpy(result)
