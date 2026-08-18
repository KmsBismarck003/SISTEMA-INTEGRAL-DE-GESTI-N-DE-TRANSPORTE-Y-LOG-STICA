"""ORQUESTADOR DEL ETL: extract -> transform -> load.

¿Qué hace?
    Ejecuta las 3 etapas del ETL en orden:
        1. extract_all():   extrae los datos crudos del MongoDB operacional.
        2. transform_all(): los convierte al modelo dimensional (estrella).
        3. load_all():      los carga en el Data Warehouse (sig_log_dw).

¿Cómo usarlo?
    python -m etl.pipeline            # desde el directorio analytics/
    python analytics/etl/pipeline.py  # con analytics/ en el sys.path

Al final imprime un resumen con la cantidad de filas cargadas por colección.
"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from etl.extract import extract_all
from etl.transform import transform_all
from etl.load import load_all
from db.mongodb import get_db, get_dw_db


def run_etl():
    """Ejecuta el proceso ETL completo y devuelve los conteos de filas cargadas."""
    print("=== SIG-LOG ETL: extract ===")
    raw = extract_all(get_db())

    print("=== SIG-LOG ETL: transform ===")
    transformed = transform_all(raw)

    print("=== SIG-LOG ETL: load ===")
    counts = load_all(transformed, get_dw_db())

    print("=== ETL completed ===")
    for name, count in counts.items():
        print(f"  {name:24} {count}")
    return counts


if __name__ == "__main__":
    run_etl()