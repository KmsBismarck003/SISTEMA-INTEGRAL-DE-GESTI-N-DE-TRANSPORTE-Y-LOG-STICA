"""ETAPA 2 DEL ETL: Transformación (transform).

¿Qué hace?
    Convierte los documentos operacionales crudos en un MODELO DIMENSIONAL
    (estrella) listo para análisis y ML.

¿Para qué sirve?
    Normaliza y enriquece los datos para que los modelos y reportes lean de un
    esquema estable y optimizado, en lugar de depender del esquema operacional.

Estructura del Data Warehouse (sig_log_dw):

  Dimensiones (snapshot actual):
    DIM_VEHICULO, DIM_OPERADOR, DIM_CLIENTE, DIM_RUTA,
    DIM_FECHA, DIM_HORA, DIM_ESTADO, DIM_CAUSA_RETRASO

  Tablas de hechos (una fila por evento):
    FACT_ENTREGA        una fila por entrega
    FACT_COMBUSTIBLE    una fila por registro de combustible
    FACT_MANTENIMIENTO  una fila por registro de mantenimiento

Los nombres de campos siguen las convenciones que esperan los modelos de
analítica (placa/marca/modelo/año/tipo/capacity_kg/odometer_km/estado/activo
para vehículos; vehicle_id, fuel_efficiency, odometer_km, vehicle_age_years,
cost para los hechos) para que el ML consuma el DW directamente.

Nota de negocio: los registros de combustible se atribuyen a la ruta de la
entrega más cercana en el tiempo del mismo vehículo (heurística documentada,
nunca un valor inventado); los que no tienen entrega cercana quedan con
ruta_id = None.
"""
import datetime

# Delivery status and delay-cause dimensions (all values used in the source)
DELIVERY_STATUSES = [
    "PENDING", "EN_RUTA", "RETORNANDO", "ENTREGADO", "COMPLETADO",
    "CANCELADO", "REBOTADO",
]
DELAY_CAUSES = [
    "NINGUNA", "TRAFICO", "CLIMA", "FALLA_MECANICA", "ADUANA",
    "CLIENTE_NO_DISPONIBLE", "DIRECCION_INCORRECTA", "OTRO",
]

# Date dimension: full range of dates present in the data (day granularity).
DATE_DIMENSIONS = {}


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


def _ensure_date_dim(dt):
    """Construye (y cachea) la fila DIM_FECHA para un datetime.

    La dimensión de fecha se genera sobre la marcha conforme se procesan los
    hechos; cada fecha distinta aparece una sola vez en DIM_FECHA."""
    if dt is None:
        return None
    key = dt.strftime("%Y%m%d")
    if key not in DATE_DIMENSIONS:
        DATE_DIMENSIONS[key] = {
            "fecha_key": int(key),                      # Clave compuesta AAAAMMDD.
            "fecha": dt.strftime("%Y-%m-%d"),
            "dia": dt.day,
            "mes": dt.month,
            "anio": dt.year,
            "trimestre": (dt.month - 1) // 3 + 1,
            "dia_semana": dt.weekday() + 1,             # 1=Lunes .. 7=Domingo.
            "nombre_dia": dt.strftime("%A"),
            "nombre_mes": dt.strftime("%B"),
            "es_fin_semana": dt.weekday() >= 5,
        }
    return DATE_DIMENSIONS[key]


def build_date_dimension():
    return list(DATE_DIMENSIONS.values())


def _build_dim_vehiculo(vehicles):
    """Convierte los vehículos operacionales en filas de DIM_VEHICULO
    (placa, marca, modelo, año, tipo, capacidad, kilometraje, sucursal...)."""
    return [
        {
            "id": str(v["_id"]),
            "placa": v.get("plate"),
            "marca": v.get("brand"),
            "modelo": v.get("model"),
            "año": v.get("year"),
            "tipo": v.get("type"),
            "capacity_kg": float(v.get("capacityKg", 0.0) or 0.0),
            "odometer_km": float(v.get("odometerKm", 0.0) or 0.0),
            "fuel_type": v.get("fuelType"),
            "branch": v.get("branch"),
            "estado": v.get("status"),
            "activo": bool(v.get("active", True)),
        }
        for v in vehicles
    ]


def _build_dim_operador(operators):
    """Convierte los operadores operacionales en filas de DIM_OPERADOR
    (nombre, documento, licencia, email, sucursal...)."""
    return [
        {
            "id": str(o["_id"]),
            "name": o.get("name"),
            "document_id": o.get("documentId"),
            "license_number": o.get("licenseNumber"),
            "license_expiry": o.get("licenseExpiry"),
            "email": o.get("email"),
            "branch": o.get("branch"),
            "estado": o.get("status"),
            "activo": bool(o.get("active", True)),
        }
        for o in operators
    ]


def _build_dim_cliente(clients):
    """Convierte los clientes operacionales en filas de DIM_CLIENTE.
    La dirección se aplaniza en ciudad/estado para facilitar el análisis."""
    out = []
    for c in clients:
        addr = c.get("address") or {}
        out.append({
            "id": str(c["_id"]),
            "name": c.get("name"),
            "document_id": c.get("documentId"),
            "city": addr.get("city"),
            "state": addr.get("state"),
            "contact_name": c.get("contactName"),
            "activo": bool(c.get("active", True)),
        })
    return out


def _build_dim_ruta(routes):
    """Convierte las rutas operacionales en filas de DIM_RUTA
    (origen, destino, distancia, duración estimada...)."""
    return [
        {
            "id": str(r["_id"]),
            "name": r.get("name"),
            "origin": r.get("origin"),
            "destination": r.get("destination"),
            "distance_km": float(r.get("distanceKm", 0.0) or 0.0),
            "estimated_duration_min": int(r.get("estimatedDurationMin", 0) or 0),
            "base_frequency": r.get("baseFrequency"),
            "activo": bool(r.get("active", True)),
        }
        for r in routes
    ]


def _build_dim_estado():
    """Construye la dimensión de estados de entrega (catálogo estático)."""
    return [
        {"estado_id": i + 1, "estado": s} for i, s in enumerate(DELIVERY_STATUSES)
    ]


def _build_dim_causa_retraso():
    """Construye la dimensión de causas de retraso (catálogo estático)."""
    return [
        {"causa_id": i + 1, "causa": c} for i, c in enumerate(DELAY_CAUSES)
    ]


def _build_hour_dimension():
    """Dimensión de hora del día (24 filas, reutilizable por los hechos).
    Cada hora se clasifica en un período: MADRUGADA, MAÑANA, TARDE o NOCHE."""
    hours = []
    for h in range(24):
        period = "MADRUGADA"
        if 6 <= h < 12:
            period = "MAÑANA"
        elif 12 <= h < 18:
            period = "TARDE"
        elif 18 <= h < 24:
            period = "NOCHE"
        hours.append({"hora_key": h, "hora": f"{h:02d}:00", "periodo": period})
    return hours


def _parse_scheduled_time(value):
    """Extrae la hora (0-23) de una cadena "HH:MM". None si no se puede."""
    if value is None:
        return None
    try:
        parts = str(value).split(":")
        return int(parts[0]) % 24
    except Exception:
        return None


def _build_vehicle_route_timeline(deliveries):
    """Construye un índice vehículo -> [(fecha_entrega, ruta_id)] que sirve para
    atribuir un registro de combustible a la ruta de la entrega activa en el
    mismo momento.

    Esta es una heurística de negocio documentada, no un valor fabricado: un
    repostaje suele hacerse justo antes o después de un viaje del mismo vehículo,
    por lo que el costo se asigna a la ruta de ese viaje. Los registros de
    combustible sin entrega cercana conservan ruta_id = None y se excluyen de
    los totales por ruta (aunque sí cuentan en los totales por vehículo/período).
    """
    timeline = {}
    for d in deliveries:
        vid = str(d.get("vehicleId", ""))
        dt = _parse_date(d.get("date"))
        rid = str(d.get("routeId", ""))
        if not vid or not dt or not rid:
            continue
        timeline.setdefault(vid, []).append((dt, rid))
    for v in timeline.values():
        v.sort(key=lambda item: item[0])
    return timeline


def _nearest_route_for_fuel(fuel_dt, vehicle_timeline, max_gap_hours=72):
    """Devuelve el id de la ruta de la entrega más cercana en el tiempo al
    registro de combustible. Si la entrega más cercana está a más de
    max_gap_hours (72h por defecto), devuelve None (no se atribuye)."""
    if fuel_dt is None or not vehicle_timeline:
        return None
    best_rid, best_gap = None, None
    for d_dt, rid in vehicle_timeline:
        gap = abs((fuel_dt - d_dt).total_seconds()) / 3600.0
        if best_gap is None or gap < best_gap:
            best_gap, best_rid = gap, rid
    if best_gap is not None and best_gap <= max_gap_hours:
        return best_rid
    return None


def transform_all(data):
    """Aplica todas las transformaciones. Devuelve un dict con el nombre de
    cada colección del DW y sus filas correspondientes.

    Parámetros:
        data: dict de la etapa extract con las colecciones operacionales crudas.
    """
    vehicles = data["vehicles"]
    operators = data["operators"]
    clients = data["clients"]
    routes = data["routes"]
    deliveries = data["deliveries"]
    fuel_records = data["fuel_records"]
    maintenance_records = data["maintenance_records"]

    # Se preparan los mapas de búsqueda (id -> fila de dimensión).
    vehicle_by_id = {v["id"]: v for v in _build_dim_vehiculo(vehicles)}
    operator_by_id = {o["id"]: o for o in _build_dim_operador(operators)}
    client_by_id = {c["id"]: c for c in _build_dim_cliente(clients)}
    route_by_id = {r["id"]: r for r in _build_dim_ruta(routes)}

    # Mapas estado/causa -> id numérico (se usan como llaves foráneas).
    status_to_id = {s: i + 1 for i, s in enumerate(DELIVERY_STATUSES)}
    cause_to_id = {c: i + 1 for i, c in enumerate(DELAY_CAUSES)}

    # Las claves de fecha se construyen sobre la marcha mientras se procesan los hechos.
    fact_entregas = []
    for d in deliveries:
        dt = _parse_date(d.get("date"))
        fecha_key = _ensure_date_dim(dt)
        hora = _parse_scheduled_time(d.get("scheduledTime"))
        incidents = d.get("incidents") or []

        vid = str(d.get("vehicleId", ""))
        opid = str(d.get("operatorId", ""))
        cid = str(d.get("clientId", ""))
        rid = str(d.get("routeId", ""))

        fact_entregas.append({
            "delivery_id": d.get("deliveryCode"),
            "fecha_key": fecha_key["fecha_key"] if fecha_key else None,
            "hora_key": hora,
            "vehicle_id": vid,
            "operador_id": opid,
            "cliente_id": cid,
            "ruta_id": rid,
            "estado_id": status_to_id.get(d.get("status"), 1),
            "causa_id": cause_to_id.get(d.get("delayReason"), 1),
            "distance_km": float(route_by_id[rid]["distance_km"]) if rid in route_by_id else 0.0,
            "estimated_duration_min": float(d.get("estimatedDurationMin", 0.0) or 0.0),
            "actual_duration_min": float(d.get("actualDurationMin")) if d.get("actualDurationMin") is not None else None,
            "delay_min": float(d.get("delayMin", 0.0) or 0.0),
            "cargo_weight_kg": float(d.get("cargoWeightKg", 0.0) or 0.0),
            "cargo_quantity": int(d.get("cargoQuantity", 0) or 0),
            "has_incident": bool(incidents),
            "num_incidents": len(incidents),
            "cargo_type": d.get("cargoType"),
            "scheduled_hour": str(hora).zfill(2) + ":00" if hora is not None else None,
            "day_of_week": fecha_key["dia_semana"] if fecha_key else None,
            "month": fecha_key["mes"] if fecha_key else None,
        })

    fact_combustible = []
    vehicle_route_timeline = _build_vehicle_route_timeline(deliveries)
    for f in fuel_records:
        dt = _parse_date(f.get("date"))
        fecha_key = _ensure_date_dim(dt)
        vid = str(f.get("vehicleId", ""))
        fact_combustible.append({
            "fuel_id": str(f["_id"]),
            "fecha_key": fecha_key["fecha_key"] if fecha_key else None,
            "vehicle_id": vid,
            "operador_id": str(f.get("operatorId", "")) if f.get("operatorId") else None,
            "ruta_id": _nearest_route_for_fuel(dt, vehicle_route_timeline.get(vid, [])),
            "liters": float(f.get("liters", 0.0) or 0.0),
            "cost": float(f.get("cost", 0.0) or 0.0),
            "odometer_km": float(f.get("odometerKm", 0.0) or 0.0),
            "fuel_efficiency": float(f.get("fuelEfficiency", 0.0) or 0.0),
            "gas_station": f.get("gasStation"),
            "status": f.get("status"),
        })

    fact_mantenimiento = []
    current_year = datetime.datetime.now().year
    for m in maintenance_records:
        dt = _parse_date(m.get("date"))
        fecha_key = _ensure_date_dim(dt)
        vid = str(m.get("vehicleId", ""))
        vehicle = vehicle_by_id.get(vid, {})
        vehicle_year = vehicle.get("año")
        age_years = max(0, current_year - int(vehicle_year)) if vehicle_year else 0
        fact_mantenimiento.append({
            "maint_id": str(m["_id"]),
            "fecha_key": fecha_key["fecha_key"] if fecha_key else None,
            "vehicle_id": vid,
            "tipo": m.get("type"),
            "description": m.get("description"),
            "cost": float(m.get("cost", 0.0) or 0.0),
            "odometer_km": float(m.get("odometerKm", 0.0) or 0.0),
            "vehicle_age_years": float(age_years),
            "provider": m.get("provider"),
            "status": m.get("status"),
        })

    result = {
        "DIM_VEHICULO": _build_dim_vehiculo(vehicles),
        "DIM_OPERADOR": _build_dim_operador(operators),
        "DIM_CLIENTE": _build_dim_cliente(clients),
        "DIM_RUTA": _build_dim_ruta(routes),
        "DIM_FECHA": build_date_dimension(),
        "DIM_HORA": _build_hour_dimension(),
        "DIM_ESTADO": _build_dim_estado(),
        "DIM_CAUSA_RETRASO": _build_dim_causa_retraso(),
        "FACT_ENTREGA": fact_entregas,
        "FACT_COMBUSTIBLE": fact_combustible,
        "FACT_MANTENIMIENTO": fact_mantenimiento,
    }
    return result