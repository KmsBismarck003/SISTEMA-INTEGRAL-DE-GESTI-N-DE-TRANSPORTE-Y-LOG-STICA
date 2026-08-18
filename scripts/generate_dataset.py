"""
SIG-LOG Dataset Generator
=========================
Generates a realistic, large-scale synthetic operational dataset for a
medium/large freight and distribution company and bulk-loads it into the
SIG-LOG operational MongoDB database (sig_log).

Scale targets:
  * 90 vehicles
  * 60 operators
  * 600 clients
  * 150 routes
  * ~24,000 deliveries
  * ~11,000 fuel records
  * ~4,500 maintenance records
  * multiple incidents across deliveries

Design notes:
  * Data respects business relationships and rules (vehicle odometer never
    decreases, fuel efficiency is computed from odometer deltas, maintenance
    cost correlates with vehicle type/age/odometer, delays correlate with
    route length, peak hours and seasonality).
  * Not all data is "perfect": there are delays, cancellations, incidents,
    occasional missing values, PENDING/REJECTED fuel records and varied
    operator workloads on purpose.
  * Uses bulk inserts (insert_many) for performance.
  * Existing users are preserved (login credentials must keep working).
  * Idempotent: it drops and regenerates the operational collections
    (vehicles, operators, clients, routes, deliveries, fuel_records,
    maintenance_records) and recreates supporting indexes.

Usage:
    python scripts/generate_dataset.py [--uri mongodb://localhost:27017/] [--seed 42]
"""
import argparse
import hashlib
import random
import string
from datetime import datetime, timedelta, timezone

from pymongo import MongoClient, ASCENDING, DESCENDING, TEXT

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
DB_NAME = "sig_log"
BATCH = 5000

# Mexican cities used as route origins/destinations and client locations
CITIES = [
    ("Monterrey", "NL"), ("CDMX", "CDMX"), ("Guadalajara", "JAL"),
    ("Querétaro", "QRO"), ("San Luis Potosí", "SLP"), ("Saltillo", "COA"),
    ("Puebla", "PUE"), ("León", "GTO"), ("Tijuana", "BCN"),
    ("Hermosillo", "SON"), ("Culiacán", "SIN"), ("Torreón", "COA"),
    ("Aguascalientes", "AGS"), ("Veracruz", "VER"), ("Mérida", "YUC"),
    ("Chihuahua", "CHH"), ("Juárez", "CHH"), ("Reynosa", "TAM"),
    ("Tampico", "TAM"), ("Colima", "COL"), ("Mazatlán", "SIN"),
]

PLANTS = [
    "Planta Toluca", "Planta Tijuana", "Planta Chiapas", "Planta Monterrey", "Planta Guadalajara",
    "Planta CDMX", "Planta Querétaro", "Planta Puebla", "Planta Mérida", "Planta Hermosillo",
    "Planta Veracruz", "Planta San Luis Potosí", "Planta Saltillo", "Planta Aguascalientes", "Planta León",
    "Planta Cancún", "Planta Chihuahua", "Planta Villahermosa", "Planta Oaxaca", "Planta Mazatlán"
]

# Approximate road distance matrix (km) between a subset of hubs.
DISTANCE_MATRIX = {
    "Monterrey": {"CDMX": 910, "Guadalajara": 725, "Saltillo": 75, "Reynosa": 225,
                  "San Luis Potosí": 510, "Torreón": 420, "Mazatlán": 690},
    "CDMX": {"Monterrey": 910, "Guadalajara": 460, "Querétaro": 220, "Puebla": 130,
             "Veracruz": 400, "León": 360, "Aguascalientes": 460, "San Luis Potosí": 420},
    "Guadalajara": {"Monterrey": 725, "CDMX": 460, "Colima": 200, "Mazatlán": 480,
                    "León": 190, "Querétaro": 320},
    "Querétaro": {"CDMX": 220, "León": 160, "San Luis Potosí": 260, "Guadalajara": 320},
    "San Luis Potosí": {"Monterrey": 510, "CDMX": 420, "Querétaro": 260, "Aguascalientes": 150},
    "Saltillo": {"Monterrey": 75, "Torreón": 350, "Chihuahua": 540},
    "Puebla": {"CDMX": 130, "Veracruz": 260},
    "León": {"CDMX": 360, "Guadalajara": 190, "Aguascalientes": 130, "Querétaro": 160},
    "Chihuahua": {"Juárez": 360, "Hermosillo": 780, "Torreón": 540},
    "Hermosillo": {"Tijuana": 760, "Culiacán": 650, "Chihuahua": 780},
    "Tijuana": {"Hermosillo": 760, "Juárez": 1400},
    "Veracruz": {"CDMX": 400, "Puebla": 260},
    "Mérida": {"Veracruz": 1100},
    "Tampico": {"San Luis Potosí": 400, "Monterrey": 470},
    "Mazatlán": {"Guadalajara": 480, "Culiacán": 210, "Monterrey": 690},
    "Colima": {"Guadalajara": 200},
    "Aguascalientes": {"León": 130, "San Luis Potosí": 150, "CDMX": 460},
    "Juárez": {"Chihuahua": 360, "Tijuana": 1400},
    "Culiacán": {"Hermosillo": 650, "Mazatlán": 210},
    "Torreón": {"Saltillo": 350, "Monterrey": 420, "Chihuahua": 540},
    "Reynosa": {"Monterrey": 225},
}

VEHICLE_MODELS = {
    "TRACTOCAMION": [
        ("Kenworth", "T680", 22000, "DIESEL"), ("Freightliner", "Cascadia", 22000, "DIESEL"),
        ("Scania", "R450", 24000, "DIESEL"), ("Peterbilt", "579", 21000, "DIESEL"),
        ("Volvo", "VNL760", 23000, "DIESEL"), ("International", "LT625", 21000, "DIESEL"),
        ("Kenworth", "T880", 25000, "DIESEL"), ("Freightliner", "Coronado", 24000, "DIESEL"),
        ("Mack", "Anthem", 22000, "DIESEL"), ("Volvo", "FH16", 26000, "DIESEL"),
    ],
    "VAN": [
        ("Mercedes-Benz", "Sprinter", 3500, "GASOLINA"), ("Ford", "Transit", 3200, "GASOLINA"),
        ("RAM", "ProMaster", 3700, "GASOLINA"), ("Chevrolet", "Express", 3000, "GASOLINA"),
        ("Nissan", "NV3500", 3400, "GASOLINA"), ("Toyota", "Hiace", 3000, "DIESEL"),
    ],
    "CAMIONETA": [
        ("Toyota", "Hilux", 1200, "GASOLINA"), ("Ford", "Ranger", 1100, "GASOLINA"),
        ("Chevrolet", "S10", 1150, "GASOLINA"), ("Isuzu", "D-Max", 1250, "DIESEL"),
    ],
}

VEHICLE_PHOTOS = {
    "TRACTOCAMION": [
        "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1592838064575-70ed626d3a44?auto=format&fit=crop&q=80&w=600"
    ],
    "VAN": [
        "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&q=80&w=600"
    ],
    "CAMIONETA": [
        "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1525609004556-c46c7d6cf0a3?auto=format&fit=crop&q=80&w=600"
    ]
}

# Reference fuel efficiency (km/L) used only to seed realistic odometer deltas;
# the actual fuelEfficiency stored per record is always computed from data.
EFFICIENCY_BY_TYPE = {"TRACTOCAMION": (2.6, 4.2), "VAN": (6.0, 9.5), "CAMIONETA": (8.0, 12.0)}

# Rendimiento estándar por categoría (misma línea base que usan los reportes
# para detectar consumo anormal: desviación < -15% respecto a este valor).
FUEL_EFFICIENCY_STANDARD = {"TRACTOCAMION": 3.8, "CAMIONETA": 8.5, "VAN": 7.0}

FUEL_PRICE = {"DIESEL": 24.3, "GASOLINA": 25.1}

GAS_STATIONS = [
    "Pemex Vasconcelos", "G500 Monterrey", "Pemex Autopista Norte", "Pemex Zaragoza",
    "Total Zaragoza Sur", "G500 Toluca", "Pemex Constitución", "RedCo Interlomas",
    "Pemex Saltillo", "G500 Puebla", "Pemex Guadalajara", "Pemex Querétaro",
    "G500 San Luis", "Pemex León", "Pemex Tampico", "RedCo Reynosa",
]

MAINTENANCE_PROVIDERS = [
    "Taller Express Mty", "Centro de Servicio Scania CDMX", "Taller Diesel del Norte",
    "Autotransportes Monterrey", "Servicio Cummins Querétaro", "Taller Hermanos López",
    "Frenos y Suspensión MX", "Mecánica Integral GDL", "Afinaciones Puebla",
    "Taller Eléctrico Central", "Servicio Volvo León", "Taller de Hélice y Caja",
]

MAINTENANCE_TYPES = ["PREVENTIVE", "CORRECTIVE"]
PREVENTIVE_DESCRIPTIONS = [
    "Cambio de aceite, filtros y revisión de frenos.",
    "Inspección mayor del motor y suspensión.",
    "Afinación mayor, bujías e inyectores.",
    "Cambio de llantas y balanceo.",
    "Revisión de sistema de aire y frenos.",
]
CORRECTIVE_DESCRIPTIONS = [
    "Falla en turbo cargador. Reemplazo de turbina y mangueras.",
    "Reemplazo de clutch y kit de arrastre.",
    "Cambio de bomba de aceite y empaques.",
    "Reparación de sistema eléctrico y alternador.",
    "Cambio de rodamientos y chumaceras.",
    "Fuga de refrigerante. Reparación de radiador.",
    "Cambio de pastillas y discos de freno.",
]

DELAY_REASONS = ["TRAFICO", "CLIMA", "FALLA_MECANICA", "ADUANA", "CLIENTE_NO_DISPONIBLE",
                 "DIRECCION_INCORRECTA", "OTRO", "NINGUNA"]
STATUS_WEIGHTS = [
    ("ENTREGADO", 62), ("COMPLETADO", 12), ("CANCELADO", 5), ("REBOTADO", 4),
    ("EN_RUTA", 5), ("RETORNANDO", 4), ("PENDING", 8),
]

CITY_NAMES = {c[0] for c in CITIES}

NAMES_M = [
    "Juan", "Carlos", "Fernando", "José", "Miguel", "Alejandro", "Roberto", "Sergio",
    "Jorge", "Luis", "Francisco", "Rafael", "Gabriel", "Adrián", "Héctor", "Víctor",
    "Rubén", "Óscar", "Antonio", "Manuel", "Raúl", "Arturo", "Mario", "Daniel",
]
NAMES_F = [
    "María", "Ana", "Laura", "Carmen", "Patricia", "Gabriela", "Verónica", "Sandra",
    "Mónica", "Claudia", "Silvia", "Rosa", "Teresa", "Alejandra", "Julia", "Paola",
    "Lucía", "Angélica", "Beatriz", "Elena",
]
SURNAMES = [
    "Pérez", "García", "López", "Martínez", "Rodríguez", "Sánchez", "Ramírez", "Cruz",
    "González", "Hernández", "Torres", "Flores", "Reyes", "Morales", "Castillo",
    "Vargas", "Mendoza", "Jiménez", "Guzmán", "Ortega", "Delgado", "Castro", "Ramos",
    "Álvarez", "Romero", "Núñez", "Fuentes", "Aguilar", "Sandoval", "Paredes",
]

CLIENT_PREFIXES = ["Distribuidora", "Comercializadora", "Supermercados", "Farmacéutica",
                   "Alimentos", "Textilera", "Ferretería", "Papelera", "Electrónica",
                   "Bebidas", "Cementera", "Química", "Autopartes", "Mueblería",
                   "Industrial", "Agroindustrial", "Frutera", "Cárnica", "Lácteos", "Plásticos"]


def weighted_choice(weights):
    total = sum(w for _, w in weights)
    r = random.uniform(0, total)
    upto = 0.0
    for item, w in weights:
        upto += w
        if upto >= r:
            return item
    return weights[-1][0]


def unique_code(prefix, index):
    return f"{prefix}-{index:05d}"


def between(lo, hi):
    return random.uniform(lo, hi)


def rand_int(lo, hi):
    return random.randint(lo, hi)


def today_utc():
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Generators
# ---------------------------------------------------------------------------
def gen_vehicles(rng, count=90):
    vehicles = []
    types = ["TRACTOCAMION"] * 55 + ["VAN"] * 22 + ["CAMIONETA"] * 13
    rng.shuffle(types)
    used_plates = set()
    for i in range(count):
        vtype = types[i % len(types)]
        brand, model, capacity, fuel = rng.choice(VEHICLE_MODELS[vtype])
        # unique-ish Mexican plate
        while True:
            plate = f"{rng.choice(string.ascii_uppercase)}{rng.choice(string.ascii_uppercase)}-{rng.randint(100, 999)}-{rng.choice(string.ascii_uppercase)}"
            if plate not in used_plates:
                used_plates.add(plate)
                break
        year = rng.randint(2012, 2025)
        # realistic odometer based on age: 60k-150k km/year
        age_years = max(1, 2026 - year)
        base_km = age_years * rng.randint(60000, 150000)
        status = rng.choices(
            ["ACTIVE", "AVAILABLE", "MAINTENANCE", "INACTIVE"],
            weights=[35, 45, 12, 8], k=1)[0]
        vehicles.append({
            "plate": plate,
            "brand": brand,
            "model": model,
            "year": year,
            "type": vtype,
            "capacityKg": float(capacity),
            "odometerKm": float(base_km + rng.randint(0, 40000)),
            "fuelType": fuel,
            "branch": PLANTS[i] if i < len(PLANTS) else rng.choice(PLANTS),
            "status": status,
            "active": status != "INACTIVE",
            "photos": VEHICLE_PHOTOS.get(vtype, []),
            "createdAt": (today_utc() - timedelta(days=rng.randint(400, 1500))).isoformat(),
        })
    return vehicles


def gen_operators(rng, count=60):
    operators = []
    used_doc = set()
    used_lic = set()
    used_names = set()
    for i in range(count):
        # Nombre completo único para evitar duplicados visibles en la UI.
        while True:
            first = rng.choice(NAMES_M + NAMES_F)
            name = f"{first} {rng.choice(SURNAMES)} {rng.choice(SURNAMES)}"
            if name not in used_names:
                used_names.add(name)
                break
        while True:
            doc = f"MX-OP-{rng.randint(1000, 99999)}"
            if doc not in used_doc:
                used_doc.add(doc)
                break
        while True:
            lic = f"LIC-{rng.randint(100000, 999999)}"
            if lic not in used_lic:
                used_lic.add(lic)
                break
        hire = today_utc() - timedelta(days=rng.randint(120, 2600))
        
        is_expired = rng.random() < 0.20
        if is_expired:
            expiry = today_utc() - timedelta(days=rng.randint(5, 120))
        else:
            expiry = today_utc() + timedelta(days=rng.randint(30, 730))
            
        issue = expiry - timedelta(days=365 * 3) # 3 years validity
        lic_type = rng.choice(["Federal Tipo A", "Federal Tipo B", "Federal Tipo C", "Estatal Clase A"])
        
        status = rng.choices(
            ["AVAILABLE", "ACTIVE", "SUSPENDED"],
            weights=[45, 45, 10], k=1)[0]
        operators.append({
            "userId": None,
            "name": name,
            "documentId": doc,
            "licenseNumber": lic,
            "licenseType": lic_type,
            "licenseIssue": issue.isoformat(),
            "licenseExpiry": expiry.isoformat(),
            "phone": f"{rng.randint(10, 99)}-{rng.randint(100, 999)}-{rng.randint(1000, 9999)}",
            "email": f"op{name.split()[0].lower()}{i}@siglog.com",
            "branch": PLANTS[i] if i < len(PLANTS) else rng.choice(PLANTS),
            "status": status,
            "active": status != "SUSPENDED",
            "createdAt": hire.isoformat(),
        })
    return operators


def link_operator_users(operators, users):
    """Ensures every generated operator matches a real operator user of the same branch
    to maintain data consistency."""
    # Group users by branch
    users_by_branch = {}
    for u in users:
        if u.get("role") == "OPERATOR" and u.get("branch"):
            branch = u["branch"]
            if branch not in users_by_branch:
                users_by_branch[branch] = []
            users_by_branch[branch].append(u)

    linked_count = 0
    for op in operators:
        branch = op["branch"]
        candidates = users_by_branch.get(branch, [])
        if candidates:
            # Pick the first available user in this branch (e.g. op_planta_toluca_1)
            user = candidates.pop(0)
            op.update({
                "userId": str(user["_id"]),
                "email": user["email"],
                # Se conserva el nombre real y único generado (no el del usuario).
            })
            linked_count += 1
        else:
            # Fallback if no users left in this branch
            found = False
            for b, u_list in users_by_branch.items():
                if u_list:
                    user = u_list.pop(0)
                    op.update({
                        "userId": str(user["_id"]),
                        "email": user["email"],
                        "branch": user["branch"]
                    })
                    linked_count += 1
                    found = True
                    break
    print(f"Linked {linked_count} operators to user accounts.")
    return operators


def sync_operator_user_names(db, operators):
    """Mantiene consistente el nombre visible del chofer: el nombre del operador
    (único, generado) se refleja también en la cuenta de usuario vinculada, para
    que login y reportes muestren a la misma persona."""
    synced = 0
    for op in operators:
        uid = op.get("userId")
        if not uid:
            continue
        try:
            from bson.objectid import ObjectId
            res = db.users.update_one(
                {"_id": ObjectId(uid)},
                {"$set": {"fullName": op["name"]}},
            )
            if res.modified_count or res.matched_count:
                synced += 1
        except Exception:
            pass
    print(f"Synced {synced} user accounts to operator names.")


def gen_clients(rng, count=600):
    clients = []
    used_doc = set()
    streets = ["Av. Constitución", "Insurgentes", "Blvd. Díaz Ordaz", "Av. Vallarta",
               "Calle Hidalgo", "Av. Revolución", "Prolongación Madero", "Boulevard Industrial",
               "Av. López Mateos", "Calle Juárez", "Av. Universidad", "Periférico Norte"]
    for i in range(count):
        while True:
            doc = f"MX-CLI-{rng.randint(1000, 99999)}"
            if doc not in used_doc:
                used_doc.add(doc)
                break
        city, state = rng.choice(CITIES)
        clients.append({
            "name": f"{rng.choice(CLIENT_PREFIXES)} {rng.choice(SURNAMES)}",
            "documentId": doc,
            "contactName": f"{rng.choice(NAMES_M + NAMES_F)} {rng.choice(SURNAMES)}",
            "email": f"contacto{rand_int(1, 9999)}@cliente.mx",
            "phone": f"{rng.randint(10, 99)}-{rng.randint(100, 999)}-{rng.randint(1000, 9999)}",
            "address": {
                "street": f"{rng.choice(streets)} {rng.randint(100, 5000)}",
                "city": city,
                "state": state,
                "zipCode": f"{rng.randint(10000, 99999)}",
            },
            "active": rng.random() < 0.92,
            "createdAt": (today_utc() - timedelta(days=rng.randint(100, 1800))).isoformat(),
        })
    return clients


def gen_routes(rng, count=150):
    routes = []
    used_names = set()
    for i in range(count):
        # pick two distinct cities with a known distance when possible
        origin, dest = rng.sample(sorted(CITY_NAMES), 2)
        dist = DISTANCE_MATRIX.get(origin, {}).get(dest) or DISTANCE_MATRIX.get(dest, {}).get(origin)
        if dist is None:
            dist = rng.randint(150, 1100)
        else:
            dist = int(dist * rng.uniform(0.9, 1.15))
        name = f"{origin}-{dest}"
        n = 2
        while name in used_names:
            name = f"{origin}-{dest}-{n}"
            n += 1
        used_names.add(name)
        # avg ~55-70 km/h including stops
        duration = int(dist / rng.uniform(50, 72) * 60)
        routes.append({
            "name": name,
            "origin": origin,
            "destination": dest,
            "distanceKm": float(dist),
            "estimatedDurationMin": duration,
            "baseFrequency": rng.randint(3, 30),
            "active": rng.random() < 0.95,
            "createdAt": (today_utc() - timedelta(days=rng.randint(120, 1400))).isoformat(),
        })
    return routes


def pick_delivery_route(routes):
    """Weighted route selection based on baseFrequency (busier routes more used)."""
    return rng.choices(routes, weights=[max(1, r["baseFrequency"]) for r in routes], k=1)[0]


def gen_delivery_date(rng, start, end):
    """Generate a delivery datetime within [start, end] with seasonal weighting."""
    days = (end - start).days
    while True:
        day_offset = rng.randint(0, days)
        date = start + timedelta(days=day_offset)
        # Seasonality: higher demand Oct-Dec, lower in Jan-Feb and mid-summer
        month = date.month
        season_weight = 1.25 if month in (10, 11, 12) else (0.75 if month in (1, 2, 7) else 1.0)
        if rng.random() < season_weight:
            return date
        if rng.random() < 0.5:  # bounded retries
            return date


def gen_scheduled_hour(rng):
    """Weighted scheduled departure hour: morning peak (7-9) and afternoon (14-17)."""
    return rng.choices(
        ["07:00", "07:30", "08:00", "08:30", "09:00", "10:00", "11:00", "12:00",
         "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
        weights=[9, 8, 10, 8, 7, 6, 5, 5, 5, 7, 8, 8, 7, 5, 3],
        k=1)[0]


def hour_value(h):
    try:
        p = h.split(":")
        return float(p[0]) + float(p[1]) / 60
    except Exception:
        return 8.0


def compute_delay(rng, route, hour):
    """Demora con señal real aprendible: las rutas largas y las horas pico
    retrasan más. La duración real se construye después como estimada + demora,
    para que el dato sea internamente consistente (el chofer reporta salida y
    llegada y la demora es la diferencia)."""
    hv = hour_value(hour)
    # Efecto de la longitud de la ruta (~0.03-0.05 min por km).
    length_effect = route["distanceKm"] * rng.uniform(0.03, 0.05)
    # Efecto de la hora del día (minutos).
    peak_effect = 0.0
    if 7.0 <= hv <= 9.5:
        peak_effect = rng.uniform(10, 30)
    elif 17.0 <= hv <= 19.5:
        peak_effect = rng.uniform(12, 35)
    base = 5.0 + length_effect + peak_effect
    # Una parte razonable de los viajes llega puntual.
    if rng.random() < 0.22:
        return 0
    noise = rng.gauss(0, 6)
    return int(max(0, round(base + noise)))


# Descripciones de carga por tipo de servicio (variedad realista).
CARGO_DESCRIPTIONS = {
    "PALETAS": ["Palets de producto terminado", "Palets de abarrotes", "Palets de envases"],
    "CAJAS": ["Cajas de producto de consumo", "Cajas de refacciones", "Cajas de empaque"],
    "GRANEL": ["Material a granel para producción", "Granel agrícola"],
    "FRAGIL": ["Producto frágil embalado", "Vidrio y cerámica embalada"],
    "REFRIGERADO": ["Carga refrigerada (cadena de frío)", "Alimentos perecederos refrigerados"],
    "LIQUIDO": ["Líquidos industriales en tambos", "Bebidas en garrafones"],
    "SUELTO": ["Mercancía suelta", "Carga mixta suelta"],
}


# Tipos de incidencia tal como los reportaría un operador durante el trayecto.
INCIDENT_TYPES = [
    "TRAFICO", "FALLA_MECANICA", "CLIMA", "RETRASO_CLIENTE",
    "DIRECCION_INCORRECTA", "ACCIDENTE", "LLANTA_PONCHADA",
]
INCIDENT_WEIGHTS = [24, 18, 14, 13, 10, 9, 12]


# Daños posibles cuando la incidencia implica daño al vehículo.
DAMAGE_DESCRIPTIONS = [
    "Daño menor en defensa delantera.",
    "Fuga de aceite por golpe en el cárter.",
    "Abolladura en el costado de la caja.",
    "Daño en el espejo lateral del copiloto.",
]


def gen_incident(rng, route, trip_start, est_min):
    """Genera una incidencia con formato de reporte del operador: ocurre DURANTE
    el viaje (hora coherente entre salida y llegada), menciona el tramo/km reales
    de la ruta y describe la situación como la reportaría un chofer."""
    itype = rng.choices(INCIDENT_TYPES, weights=INCIDENT_WEIGHTS, k=1)[0]
    origin = route.get("origin", "origen")
    dest = route.get("destination", "destino")
    km = rng.randint(5, max(6, int(route.get("distanceKm", 100))))
    dur = rng.randint(15, 60)
    minutes_into = max(5, int(est_min * rng.uniform(0.08, 0.9)))
    inc_time = trip_start + timedelta(minutes=minutes_into)

    if itype == "TRAFICO":
        desc = (f"Tráfico pesado en el km {km} de la autopista {origin}–{dest}; "
                f"se circuló a baja velocidad durante {dur} min.")
    elif itype == "FALLA_MECANICA":
        desc = (f"Se encendió el testigo de motor a la altura de {dest}; se detuvo "
                f"{dur} min para revisión y se continuó la marcha.")
    elif itype == "CLIMA":
        desc = (f"Lluvia intensa y neblina en el tramo {origin}–{dest}; se redujo "
                "la velocidad por seguridad.")
    elif itype == "RETRASO_CLIENTE":
        desc = (f"No había personal en recepción del cliente; se esperó {dur} min "
                "hasta confirmar la entrega.")
    elif itype == "DIRECCION_INCORRECTA":
        desc = ("La dirección registrada del cliente era incorrecta; se contactó "
                "al encargado y se reubicó la entrega.")
    elif itype == "ACCIDENTE":
        desc = (f"Choque menor por alcance en el libramiento de {dest}; sin "
                "lesionados, se levantó acta y se continuó.")
    else:  # LLANTA_PONCHADA
        desc = (f"Llanta del eje trasero ponchada en el km {km}; se cambió por la "
                "de refacción y se continuó.")

    vehicle_damage = itype == "ACCIDENTE" or (itype == "FALLA_MECANICA" and rng.random() < 0.3)
    damage_description = rng.choice(DAMAGE_DESCRIPTIONS) if vehicle_damage else None

    return {
        "time": inc_time.isoformat(),
        "type": itype,
        "description": desc,
        "vehicleDamage": vehicle_damage,
        "damageDescription": damage_description,
        "damagePhoto": None,
    }


def incident_delay_reason(rng, incidents):
    """Razón de demora consistente con la incidencia reportada; si no hay
    incidencia, se elige ponderada entre las causas operativas reales."""
    if incidents:
        mapping = {
            "TRAFICO": "TRAFICO",
            "FALLA_MECANICA": "FALLA_MECANICA",
            "LLANTA_PONCHADA": "FALLA_MECANICA",
            "CLIMA": "CLIMA",
            "RETRASO_CLIENTE": "CLIENTE_NO_DISPONIBLE",
            "ACCIDENTE": "OTRO",
            "DIRECCION_INCORRECTA": "DIRECCION_INCORRECTA",
        }
        return mapping.get(incidents[0]["type"], "OTRO")
    return rng.choices(
        [r for r in DELAY_REASONS if r != "NINGUNA"],
        weights=[22, 19, 16, 13, 10, 9, 11], k=1)[0]


def delivery_notes(rng, client, status, delay):
    """Notas de entrega variadas y realistas, como las escribiría el chofer al
    reportar su viaje."""
    cname = (client or {}).get("name", "el cliente")
    if status in ("ENTREGADO", "COMPLETADO"):
        opts = [
            "Entrega confirmada en recepción.",
            f"Recibió la mercancía el personal de {cname}.",
            "Firma de recibido en dispositivo móvil.",
            "Se entregó en el almacén; todo en orden.",
            "Cliente solicitó dejar la carga en patio de maniobras.",
        ]
        if delay > 30:
            opts.append(f"Llegada con {delay} min de retraso; se avisó por teléfono.")
        return rng.choice(opts)
    if status == "REBOTADO":
        return "Cliente no disponible en el domicilio; se devolvió la carga a la planta."
    if status == "RETORNANDO":
        return "Entrega concluida; unidad en retorno a la base."
    if status == "EN_RUTA":
        return "Unidad en camino; sin novedades."
    return None


def gen_deliveries(rng, routes, clients, vehicles, operators, count=24000):
    """Genera entregas con ciclo de vida de viaje realista: el chofer 'reporta'
    salida (departedAt) y llegada (deliveredAt), la demora es la diferencia
    coherente con la duración real, y las incidencias son reportes del operador
    ocurridos durante el trayecto."""
    deliveries = []
    start = today_utc() - timedelta(days=730)
    end = today_utc() + timedelta(days=3)
    active_vehicles = [v for v in vehicles if v["active"]]
    active_ops = [o for o in operators if o["active"]]
    active_clients = [c for c in clients if c["active"]]
    client_by_id = {str(c["_id"]): c for c in clients}

    # Perfil de confiabilidad por operador: variación natural (sin hacks).
    op_profiles = {str(o["_id"]): rng.uniform(0.75, 1.25) for o in active_ops}

    codes = [f"DLV-{10000 + i}" for i in range(count)]
    now = today_utc()

    for i in range(count):
        route = pick_delivery_route(routes)
        client = rng.choice(active_clients)
        operator = rng.choice(active_ops)
        profile = op_profiles.get(str(operator["_id"]), 1.0)

        # Vehículo de la misma sucursal que el operador cuando sea posible.
        branch_vehicles = [v for v in active_vehicles if v["branch"] == operator["branch"]]
        vehicle = rng.choice(branch_vehicles) if branch_vehicles else rng.choice(active_vehicles)

        date = gen_delivery_date(rng, start, end)
        scheduled = gen_scheduled_hour(rng)

        # Una entrega no puede estar cerrada antes de su fecha.
        if date > now:
            status = "PENDING"
        else:
            status = weighted_choice(STATUS_WEIGHTS)
            days_ago = (now - date).days
            if days_ago <= 3:
                status = weighted_choice([("EN_RUTA", 40), ("PENDING", 35), ("RETORNANDO", 15), ("ENTREGADO", 10)])
            elif days_ago <= 10:
                status = weighted_choice([("ENTREGADO", 55), ("COMPLETADO", 15), ("RETORNANDO", 15), ("EN_RUTA", 5), ("PENDING", 10)])

        estimated = route["estimatedDurationMin"]

        # Incidencias solo en viajes que realmente ocurrieron; la probabilidad
        # depende de la confiabilidad del operador y la longitud de la ruta.
        trip_happened = status in ("ENTREGADO", "COMPLETADO", "RETORNANDO", "EN_RUTA", "REBOTADO")
        incident_prob = 0.16 * (1.0 / max(0.4, profile)) * min(1.5, 0.7 + route["distanceKm"] / 1500.0)
        incidents = []
        if trip_happened and rng.random() < incident_prob:
            for _ in range(1 if rng.random() < 0.85 else 2):
                incidents.append(gen_incident(rng, route, date, estimated))

        # Demora: señal base (ruta + hora pico) escalada por el operador, más el
        # efecto de las incidencias. Coherente con la duración real.
        delay = int(compute_delay(rng, route, scheduled) * profile)
        if incidents:
            delay += rng.randint(25, 70)
        delay = max(0, delay)

        delay_reason = "NINGUNA"
        if delay > 0:
            delay_reason = incident_delay_reason(rng, incidents)

        actual = None
        departed_at = None
        delivered_at = None
        arrived_ok = None

        if status in ("ENTREGADO", "COMPLETADO", "RETORNANDO"):
            actual = estimated + delay
            departed_at = date.isoformat()
            delivered_at = (date + timedelta(minutes=actual)).isoformat()
            arrived_ok = True
        elif status in ("EN_RUTA", "REBOTADO"):
            departed_at = date.isoformat()
            if status == "REBOTADO":
                arrived_ok = False

        ct = rng.choice(list(CARGO_DESCRIPTIONS.keys()))

        doc = {
            "deliveryCode": codes[i],
            "clientId": str_id(client),
            "routeId": str_id(route),
            "vehicleId": str_id(vehicle),
            "operatorId": str_id(operator),
            "date": date.isoformat(),
            "scheduledTime": scheduled,
            "estimatedDurationMin": estimated,
            "actualDurationMin": actual,
            "delayMin": delay,
            "delayReason": delay_reason,
            "cargoType": ct,
            "cargoDescription": rng.choice(CARGO_DESCRIPTIONS[ct]),
            "cargoWeightKg": round(min(vehicle["capacityKg"] * 0.6, rng.uniform(500, vehicle["capacityKg"] * 0.85)), 1),
            "cargoQuantity": rng.randint(10, 800),
            "departedAt": departed_at,
            "deliveredAt": delivered_at,
            "status": status,
            "incidents": incidents,
            "arrivedOk": arrived_ok,
            "deliveryEvidence": None,
            "deliveryNotes": delivery_notes(rng, client_by_id.get(str_id(client)), status, delay),
            "createdAt": date.isoformat(),
            "updatedAt": date.isoformat(),
        }
        deliveries.append(doc)
    return deliveries


def gen_fuel_records(rng, vehicles, operators, deliveries, count=11000):
    """Generates fuel records consistent with each vehicle's odometer history."""
    records = []
    # Calculate target records per vehicle
    active_vehicles = [v for v in vehicles if v["active"]]
    if not active_vehicles:
        return []
        
    records_per_vehicle = count // len(active_vehicles)
    if records_per_vehicle == 0:
        records_per_vehicle = 1
        
    start_date = today_utc() - timedelta(days=730)
    end_date = today_utc()

    # Índice vehículo -> [(fecha, deliveryCode)] para vincular cada repostaje
    # a un viaje real del mismo vehículo (consistencia del historial del chofer).
    veh_trips = {}
    for d in deliveries:
        vid = str(d.get("vehicleId", ""))
        try:
            ddate = datetime.fromisoformat(str(d.get("date", "")).replace("Z", "+00:00"))
        except Exception:
            continue
        veh_trips.setdefault(vid, []).append((ddate, d.get("deliveryCode")))
    for trips in veh_trips.values():
        trips.sort(key=lambda t: t[0])

    for v in active_vehicles:
        vid = v["_id"]
        vid_str = str(vid)
        odo = v["odometerKm"]
        # Distancia total recorrida coherente con el odómetro: la mayor parte
        # del kilometraje acumulado corresponde a viajes de carga.
        total_dist = odo * rng.uniform(0.7, 0.95)
        start_odo = max(5000.0, odo - total_dist)
        
        # Perfil de eficiencia PERSISTENTE del vehículo (motor, mantenimiento,
        # desgaste): se fija una sola vez y solo varía ±8% por repostaje. Antes
        # cada registro era independiente, así que los promedios por unidad se
        # amontonaban y los rankings de consumo salían casi iguales.
        eff_min, eff_max = EFFICIENCY_BY_TYPE[v["type"]]
        standard = FUEL_EFFICIENCY_STANDARD.get(v["type"], 6.0)
        if rng.random() < 0.12:
            # Unidad "problema" (~12% de la flota): rendimiento claramente
            # inferior al estándar de su categoría (desgaste severo, mal
            # mantenimiento o carga pesada). Genera la cola de la detección
            # de consumo anormal con severidad variada (-15% a -42%).
            base_eff = rng.uniform(eff_min * 0.85, standard * 0.80)
        else:
            # Flota normal: la mayoría opera cerca del estándar de su tipo.
            base_eff = rng.gauss(standard * 0.98, (eff_max - eff_min) * 0.10)
            base_eff = max(eff_min * 0.95, min(eff_max * 1.05, base_eff))
        # Desgaste ligero según kilometraje acumulado.
        wear = min(0.5, max(0.0, (odo - 50000.0) / 600000.0))
        base_eff *= (1.0 - wear * 0.06)
        
        # Average days between refuels
        avg_days = 730.0 / records_per_vehicle
        
        current_date = start_date
        current_odo = start_odo
        
        for i in range(records_per_vehicle):
            jitter = rng.uniform(0.5, 1.5)
            current_date += timedelta(days=avg_days * jitter)
            if current_date > end_date:
                break
                
            dist_jitter = rng.uniform(0.6, 1.4)
            dist = (total_dist / records_per_vehicle) * dist_jitter
            current_odo += dist
            
            eff = base_eff * rng.uniform(0.92, 1.08)
            eff = max(1.5, eff)  # piso de seguridad
            liters = round(dist / eff, 1)
            if liters <= 0:
                liters = 1.0
            price = FUEL_PRICE[v["fuelType"]]
            cost = round(liters * price * rng.uniform(0.97, 1.05), 2)
            
            status = rng.choices(["APPROVED", "PENDING", "REJECTED"], weights=[85, 10, 5], k=1)[0]

            # Vincula el repostaje al viaje más cercano del mismo vehículo
            # (hasta 12 h) para que la trazabilidad chofer-viaje-combustible sea
            # consistente en el ~45% de los registros.
            delivery_id = None
            if rng.random() < 0.45 and vid_str in veh_trips:
                best = min(veh_trips[vid_str], key=lambda t: abs((t[0] - current_date).total_seconds()))
                if abs((best[0] - current_date).total_seconds()) <= 12 * 3600:
                    delivery_id = best[1]
            
            records.append({
                "vehicleId": vid_str,
                "date": current_date.isoformat(),
                "liters": liters,
                "cost": cost,
                "odometerKm": round(current_odo, 1),
                "fuelType": v["fuelType"],
                "gasStation": rng.choice(GAS_STATIONS),
                "fuelEfficiency": round(eff, 2),
                "operatorId": str_id(rng.choice([o for o in operators if o["active"] and o["branch"] == v["branch"]])) if [o for o in operators if o["active"] and o["branch"] == v["branch"]] else str_id(rng.choice([o for o in operators if o["active"]])),
                "ticketNumber": f"TKT-{rng.randint(10000, 99999)}",
                "ticketPhoto": None,
                "status": status,
                "rejectionReason": "Kilometraje inconsistente" if status == "REJECTED" else None,
                "deliveryId": delivery_id,
            })
            
    return records[:count]


def gen_maintenance_records(rng, vehicles, count=4500):
    """Generates maintenance records correlated with vehicle type/age/odometer."""
    records = []
    ids = [v["_id"] for v in vehicles if v["active"]]
    for i in range(count):
        vid = rng.choice(ids)
        v = next(x for x in vehicles if x["_id"] == vid)
        year = v["year"]
        age = 2026 - year
        mtype = rng.choices(["PREVENTIVE", "CORRECTIVE"], weights=[72, 28], k=1)[0]
        date = today_utc() - timedelta(days=rng.randint(0, 700))
        odo = max(10000, v["odometerKm"] - rng.randint(5000, 80000))
        # Cost correlates with odometer and vehicle age (real, learnable signal)
        odo_factor = (odo / 100000.0) * rng.uniform(800, 1400)
        age_factor = age * rng.uniform(200, 500)
        if mtype == "PREVENTIVE":
            cost = round(3000 + odo_factor * 0.8 + age_factor * 0.5 + rng.gauss(0, 1500), 2)
            desc = rng.choice(PREVENTIVE_DESCRIPTIONS)
            next_maint = date + timedelta(days=rng.randint(90, 200))
            status = rng.choices(["COMPLETED", "SCHEDULED"], weights=[75, 25], k=1)[0]
        else:
            cost = round(9000 + odo_factor * 2.2 + age_factor * 1.2 + rng.gauss(0, 4000), 2)
            desc = rng.choice(CORRECTIVE_DESCRIPTIONS)
            next_maint = date + timedelta(days=rng.randint(120, 260))
            status = rng.choices(["COMPLETED", "SCHEDULED"], weights=[70, 30], k=1)[0]
        cost = max(1500.0, cost)
        notes = ""
        if status == "COMPLETED":
            notes = f"El servicio se realizó conforme a lo planeado. {rng.choice(['Sin fallas secundarias detectadas.', 'Se recomienda revisar balatas en próximo servicio.', 'Presión de neumáticos ajustada.', 'Nivel de fluidos óptimo.', 'Se realizó lavado de motor.'])}"
        
        records.append({
            "vehicleId": str_id(v),
            "type": mtype,
            "date": date.isoformat(),
            "odometerKm": round(odo, 1),
            "description": desc,
            "cost": cost,
            "provider": rng.choice(MAINTENANCE_PROVIDERS),
            "nextMaintenanceDate": next_maint.isoformat(),
            "status": status,
            "alertTriggered": status == "SCHEDULED" and next_maint < today_utc(),
            "notes": notes,
        })
    return records


def str_id(doc):
    """ObjectId -> hex string, matching how the backend stores String reference fields."""
    return str(doc["_id"])


def bulk_insert(collection, docs):
    for i in range(0, len(docs), BATCH):
        chunk = docs[i:i + BATCH]
        if chunk:
            collection.insert_many(chunk)


def build_indexes(db):
    """Creates only non-conflicting secondary indexes.

    The backend owns the application indexes (unique deliveryCode, plate, etc.)
    via Spring Data's auto-index-creation. Creating them here under a different
    index name would collide with the backend on startup (MongoDB error 85
    IndexOptionsConflict), so they are intentionally left to the application.
    """
    db.deliveries.create_index([("date", DESCENDING)])
    db.deliveries.create_index([("vehicleId", ASCENDING), ("date", DESCENDING)])
    db.deliveries.create_index([("operatorId", ASCENDING), ("date", DESCENDING)])
    db.deliveries.create_index([("routeId", ASCENDING), ("date", DESCENDING)])
    db.deliveries.create_index([("clientId", ASCENDING), ("date", DESCENDING)])
    db.fuel_records.create_index([("vehicleId", ASCENDING), ("date", DESCENDING)])
    db.fuel_records.create_index([("date", DESCENDING)])
    db.maintenance_records.create_index([("vehicleId", ASCENDING), ("date", DESCENDING)])
    db.maintenance_records.create_index([("date", DESCENDING)])


def main():
    parser = argparse.ArgumentParser(description="SIG-LOG dataset generator")
    parser.add_argument("--uri", default="mongodb://localhost:27017/")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--vehicles", type=int, default=90)
    parser.add_argument("--operators", type=int, default=60)
    parser.add_argument("--clients", type=int, default=600)
    parser.add_argument("--routes", type=int, default=150)
    parser.add_argument("--deliveries", type=int, default=24000)
    parser.add_argument("--fuel", type=int, default=11000)
    parser.add_argument("--maintenance", type=int, default=4500)
    args = parser.parse_args()

    global rng
    rng = random.Random(args.seed)

    client = MongoClient(args.uri)
    db = client[DB_NAME]

    print(f"[1/7] Generating {args.vehicles} vehicles...")
    vehicles = gen_vehicles(rng, args.vehicles)
    db.vehicles.drop()
    bulk_insert(db.vehicles, vehicles)

    print(f"[2/7] Generating {args.operators} operators...")
    operators = gen_operators(rng, args.operators)
    users = list(db.users.find())
    operators = link_operator_users(operators, users)
    # Los nombres generados ya son únicos y reales (nombre + dos apellidos);
    # se reflejan también en la cuenta de usuario para mantener consistencia.
    sync_operator_user_names(db, operators)
    db.operators.drop()
    bulk_insert(db.operators, operators)

    print(f"[3/7] Generating {args.clients} clients...")
    clients = gen_clients(rng, args.clients)
    db.clients.drop()
    bulk_insert(db.clients, clients)

    print(f"[4/7] Generating {args.routes} routes...")
    routes = gen_routes(rng, args.routes)
    db.routes.drop()
    bulk_insert(db.routes, routes)

    # re-read with ObjectId populated
    def load(col):
        return list(db[col].find())
    vehicles = load("vehicles")
    operators = load("operators")
    clients = load("clients")
    routes = load("routes")

    print(f"[5/7] Generating {args.deliveries} deliveries...")
    deliveries = gen_deliveries(rng, routes, clients, vehicles, operators, args.deliveries)
    db.deliveries.drop()
    bulk_insert(db.deliveries, deliveries)

    print(f"[6/7] Generating {args.fuel} fuel records...")
    fuel = gen_fuel_records(rng, vehicles, operators, deliveries, args.fuel)
    db.fuel_records.drop()
    bulk_insert(db.fuel_records, fuel)

    print(f"[7/7] Generating {args.maintenance} maintenance records...")
    maint = gen_maintenance_records(rng, vehicles, args.maintenance)
    db.maintenance_records.drop()
    bulk_insert(db.maintenance_records, maint)

    print("Building indexes...")
    build_indexes(db)

    print("Dataset generation completed.")
    print("  vehicles:", db.vehicles.count_documents({}))
    print("  operators:", db.operators.count_documents({}))
    print("  clients:", db.clients.count_documents({}))
    print("  routes:", db.routes.count_documents({}))
    print("  deliveries:", db.deliveries.count_documents({}))
    print("  fuel_records:", db.fuel_records.count_documents({}))
    print("  maintenance_records:", db.maintenance_records.count_documents({}))


if __name__ == "__main__":
    main()