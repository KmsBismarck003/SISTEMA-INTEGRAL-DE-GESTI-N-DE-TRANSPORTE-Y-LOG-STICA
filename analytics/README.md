# SIG-LOG Analytics — ETL, Data Warehouse & Machine Learning

Microservicio de Python (FastAPI) que ejecuta el pipeline **ETL → Data Warehouse dimensional**, los **modelos de Machine Learning** y los **reportes operativos** del SIG-LOG. Todos los endpoints (salvo `/` y `/health`) exigen un JWT válido emitido por el backend Spring (mismo `JWT_SECRET`).

## 🧰 Stack

- Python 3.11+ · FastAPI · Uvicorn
- pandas, numpy, scikit-learn, joblib, networkx
- pymongo (MongoDB operacional `sig_log` y Data Warehouse `sig_log_dw`)
- pydantic, python-dotenv

## 📁 Estructura

```
analytics
├── main.py            # API REST (FastAPI) — entry point
├── config.py          # Configuración desde variables de entorno
├── security.py        # Validación JWT HS256 (stdlib) compartida con Spring
├── etl/               # Pipeline ETL
│   ├── extract.py     #   Extracción desde la base operacional
│   ├── transform.py   #   Limpieza y enriquecimiento
│   ├── load.py        #   Carga en sig_log_dw (esquema en estrella)
│   └── pipeline.py    #   Orquestación (idempotente, full refresh)
├── models/
│   ├── kmeans/        #   Clusterización de flota (K-Means)
│   ├── routes_kmeans/ #   Clusterización de rutas
│   ├── pca/           #   Análisis de componentes principales
│   ├── delay_predictor/ # Predicción de retrasos (RandomForest) + entrenamiento
│   ├── fuel_diagnostic.py
│   ├── maintenance_predictor.py
│   └── operational_reports.py  # 26 métricas operativas
├── db/                # Conexiones MongoDB (mongodb.py)
├── routing/           # Optimización de rutas (Dijkstra + ML)
└── tests/             # pytest (7 pruebas)
```

## 🔌 API (`/api/analytics`) — requiere `Authorization: Bearer <JWT>`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/kmeans?n_clusters=` | Clusterización de la flota |
| GET | `/routes-kmeans?n_clusters=` | Clusterización de rutas |
| GET | `/pca` | Análisis de componentes principales |
| GET | `/fuel-diagnostics` | Diagnóstico de combustible (sin valores inventados; `SIN_DATOS` si no hay datos) |
| GET | `/maintenance-prediction?odometer=&age=` | Predicción de costo de mantenimiento |
| POST | `/predict-delay` | Predice el retraso de una entrega |
| POST | `/train` | Entrena/re-entrena el modelo de retraso |
| GET | `/delay-model-status` | Estado y métricas del modelo de retraso |
| GET | `/operational-reports` | Reportes operativos con filtros (año/mes/planta/vehículo/operador/ruta/estado/incidente) |
| GET | `/routing/*` | Optimización de rutas |
| GET | `/health` | Health check (sin autenticación) |

## 🚀 Ejecución

```bash
cd analytics
python -m venv venv
venv\Scripts\activate          # Windows  (Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
python main.py                 # http://localhost:8000
```

## ⚙️ Configuración

Copia `.env.example` a `.env` (y en la raíz el `.env.example` principal). `JWT_SECRET` debe coincidir con el del backend:

| Variable | Default | Descripción |
|---|---|---|
| `MONGO_URI` | `mongodb://localhost:27017/` | Conexión a MongoDB |
| `DB_NAME` | `sig_log` | Base operacional |
| `DW_DB_NAME` | `sig_log_dw` | Base dimensional (Data Warehouse) |
| `ANALYTICS_PORT` | `8000` | Puerto del servicio |
| `ANALYTICS_HOST` | `0.0.0.0` | Host de escucha |
| `JWT_SECRET` | (solo dev) | Secreto compartido HS256 con Spring |
| `CORS_ORIGIN` | `http://localhost:5173` | Origen del frontend permitido |
| `REQUIRE_AUTH` | `true` | Exigir JWT en todos los endpoints |

## 🗄️ ETL y Data Warehouse

```bash
python -m etl.pipeline
```

El pipeline es **idempotente** (full refresh) y construye `sig_log_dw` con esquema en estrella:

- **Dimensiones**: `DIM_VEHICULO`, `DIM_OPERADOR`, `DIM_CLIENTE`, `DIM_RUTA`, `DIM_FECHA`, `DIM_HORA`, `DIM_ESTADO`, `DIM_CAUSA_RETRASO`.
- **Hechos**: `FACT_ENTREGA`, `FACT_COMBUSTIBLE`, `FACT_MANTENIMIENTO`.

Los modelos ML leen **del DW**, no de valores fabricados. Si un vehículo no tiene datos de combustible se reporta `SIN_DATOS` (sin `fillna` ni inventos). El predictor de mantenimiento devuelve `model_trained=false` con la razón cuando hay menos de 6 registros.

## 🧪 Pruebas

```bash
python -m pytest tests -v
```

Las 7 pruebas verifican: DW poblado e íntegro, convenciones de campos, eficiencia de combustible real (no fabricada), honestidad del predictor de mantenimiento, estado del modelo de retrasos y manejo de `SIN_DATOS`.