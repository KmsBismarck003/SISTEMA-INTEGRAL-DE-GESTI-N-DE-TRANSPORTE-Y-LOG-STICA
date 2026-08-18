"""ETAPA 1 DEL ETL: Extracción (extract).

¿Qué hace?
    Lee TODOS los documentos crudos de las colecciones operacionales del MongoDB
    de origen (sig_log) y los carga en memoria como listas de dicts.

¿Para qué sirve?
    Es la primera fase del proceso ETL: saca los datos de la base operacional
    para que la siguiente etapa (transform) los convierta al modelo dimensional.

Colecciones extraídas:
    vehicles, operators, clients, routes, deliveries, fuel_records,
    maintenance_records.

El parámetro batch_size define cuántos registros se procesan por lote; aunque
aquí se usa find() completo, la intención es dejar preparado el manejo por lotes
para conjuntos de datos grandes.
"""
from db.mongodb import get_db

# Colecciones operacionales que se extraen en cada corrida del ETL.
COLLECTIONS = [
    "vehicles",
    "operators",
    "clients",
    "routes",
    "deliveries",
    "fuel_records",
    "maintenance_records",
]


def extract_all(db=None, batch_size=5000):
    """Carga cada colección operacional en memoria como listas de dicts.

    Retorna un dict {nombre_coleccion: [doc, ...]}. Los documentos se decodifican
    a dicts planos para que la etapa de transformación los procese sin depender
    de cursores de pymongo.
    """
    db = db if db is not None else get_db()
    data = {}
    for name in COLLECTIONS:
        docs = [dict(d) for d in db[name].find()]
        data[name] = docs
        print(f"  extracted {len(docs):>7} from {name}")
    return data