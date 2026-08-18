"""ETAPA 3 DEL ETL: Carga (load).

¿Qué hace?
    Escribe las filas ya transformadas en la base del Data Warehouse
    (sig_log_dw), creando/actualizando las colecciones dimensionales y de hechos.

¿Para qué sirve?
    Es la última fase del ETL: materializa el modelo estrella (dimensiones +
    hechos) que luego consumen los modelos de ML y los reportes operativos.

La carga es IDEMPOTENTE: cada colección se elimina y se recrea con el snapshot
actual (refresco completo), por lo que re-ejecutar el pipeline es seguro.
"""
from db.mongodb import get_dw_db

# Tamaño de lote para insert_many (evita inserts gigantes en una sola operación).
BATCH = 5000


def load_all(transformed, dw=None):
    """Carga las filas transformadas en el DW. Cada colección se dropea y
    recrea (refresco completo). Retorna un dict {nombre: cantidad de filas}."""
    dw = dw if dw is not None else get_dw_db()
    counts = {}
    for name, rows in transformed.items():
        dw[name].drop()
        if rows:
            for i in range(0, len(rows), BATCH):
                dw[name].insert_many(rows[i:i + BATCH])
        counts[name] = len(rows)
        print(f"  loaded {len(rows):>7} into {name}")
    build_dw_indexes(dw)
    return counts


def build_dw_indexes(dw):
    """Crea los índices de las tablas de hechos y dimensiones del DW.

    Los índices aceleran los filtros y agrupaciones que usan los reportes y los
    modelos (por fecha, vehículo, operador, ruta, estado, etc.). Los índices
    únicos en las dimensiones evitan ids duplicados."""
    dw["FACT_ENTREGA"].create_index("fecha_key")
    dw["FACT_ENTREGA"].create_index("vehicle_id")
    dw["FACT_ENTREGA"].create_index("operador_id")
    dw["FACT_ENTREGA"].create_index("cliente_id")
    dw["FACT_ENTREGA"].create_index("ruta_id")
    dw["FACT_ENTREGA"].create_index("estado_id")
    dw["FACT_COMBUSTIBLE"].create_index("vehicle_id")
    dw["FACT_COMBUSTIBLE"].create_index("fecha_key")
    dw["FACT_MANTENIMIENTO"].create_index("vehicle_id")
    dw["FACT_MANTENIMIENTO"].create_index("fecha_key")
    dw["DIM_VEHICULO"].create_index("id", unique=True)
    dw["DIM_OPERADOR"].create_index("id", unique=True)
    dw["DIM_CLIENTE"].create_index("id", unique=True)
    dw["DIM_RUTA"].create_index("id", unique=True)