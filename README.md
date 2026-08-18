# SIG-LOG — Sistema Integral de Gestión de Transporte y Logística

Plataforma full-stack para la administración, monitoreo y optimización de operaciones de transporte y logística de una flota vehicular: **usuarios con RBAC**, ciclo completo de **entregas**, **combustible**, **mantenimiento**, **rutas**, **ETL → Data Warehouse dimensional**, **Machine Learning** y **reportes operativos**.

> Proyecto académico/profesional de ingeniería de software. Auditoría y cumplimiento en [`REPORT.md`](REPORT.md).

---

## 📌 Características

- **Autenticación y control de acceso (RBAC)**: roles `ADMIN`, `ANALYST`, `SUPERVISOR` y `OPERATOR` con JWT (Spring Security + FastAPI comparten el mismo secreto).
- **Gestión integral**: vehículos, operadores, clientes, rutas, plantas, entregas, combustible, mantenimiento e incidentes.
- **Dashboard por rol**: vistas especializadas para admin, analista, supervisor y operador (React + Tailwind + Recharts + Leaflet).
- **ETL real → Data Warehouse**: pipeline `extract → transform → load` construye `sig_log_dw` con esquema en estrella (8 dimensiones + 3 hechos).
- **Machine Learning honesto**: predicción de costos de mantenimiento (R²≈0.90), predicción de retrasos (MAE≈17 min), clusterización de flota/rutas (K-Means), PCA y diagnóstico de combustible. Modelos entrenados sobre el DW, con métricas reales train/test y estados de "datos insuficientes".
- **Optimización de rutas**: scoring multi-criterio con OSRM + red de grafos (Dijkstra) y componente ML.
- **Dataset realista a gran escala**: 90 vehículos, 60 operadores, 600 clientes, 150 rutas, 24,000 entregas, 11,000 registros de combustible y 4,500 mantenimientos (generado con seed reproducible).
- **Seguridad**: hashes bcrypt nunca se serializan, `JWT_SECRET` por entorno, CORS restringido y endpoints de analytics protegidos.

---

## 🏗️ Arquitectura

```
┌────────────────────┐      ┌─────────────────────┐      ┌──────────────────────┐
│   Frontend (Vite)  │      │  Backend (Spring)   │      │  Analytics (FastAPI) │
│  React + TS + TW   │ ───► │  REST API + JWT     │ ───► │  ETL · ML · Reports  │
│      :5173         │      │      :8080          │      │      :8000           │
└────────────────────┘      └─────────────────────┘      └──────────────────────┘
        │                          │                             │
        └──────────────┬───────────┴─────────────────────────────┘
                       ▼
              ┌───────────────────┐
              │  MongoDB (Docker) │   sig_log (operacional) · sig_log_dw (dimensional)
              │      :27017       │
              └───────────────────┘
```

| Capa | Tecnología |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, Recharts, Leaflet, lucide-react, jspdf, xlsx |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data MongoDB, JJWT, Lombok |
| Analytics | Python 3, FastAPI, pandas, numpy, scikit-learn, joblib, networkx, pymongo |
| Base de datos | MongoDB 6.0 (Docker) |
| Rutas | OSRM + Nominatim (OpenStreetMap) |

---

## 📁 Estructura del proyecto

```
D:\HR
├── backend/            # API REST Spring Boot (Java 21, Maven)
│   └── src/main/java/com/siglog
│       ├── controllers/   # Auth, users, vehicles, deliveries, fuel, maintenance...
│       ├── services/      # Lógica de negocio
│       ├── routing/       # Optimización de rutas (OSRM, scoring, grafos)
│       └── security/      # JWT, filtros, WebSecurityConfig
├── frontend/           # SPA React + TypeScript + Vite
│   └── src
│       ├── pages/         # Login + dashboards por rol (admin/analyst/supervisor/operator)
│       ├── api/           # Clientes axios + interceptor JWT
│       └── components/    # charts, dashboard, layout, ui
├── analytics/          # Microservicio FastAPI: ETL, DW, ML, reportes
│   ├── etl/               # extract.py → transform.py → load.py → pipeline.py
│   ├── models/            # kmeans, pca, delay_predictor, maintenance_predictor, fuel_diagnostic...
│   ├── db/                # Conexiones MongoDB
│   └── routing/           # Optimización de rutas (Dijkstra + ML)
├── scripts/            # generate_dataset.py (dataset sintético realista, seed reproducible)
├── data/               # Datos locales de MongoDB (NO se versiona)
├── database_data/      # Volumen de datos de Docker (NO se versiona)
├── docker-compose.yml  # MongoDB 6.0
├── start.bat / start.ps1  # Inicio del stack completo
└── REPORT.md           # Informe final de auditoría y cumplimiento
```

---

## 🚀 Inicio rápido

### Requisitos
- Docker (para MongoDB)
- Java 21 + Maven (wrapper incluido en `backend/`)
- Python 3.11+ y Node.js 20+

### 1. Base de datos
```bash
docker compose up -d
```

### 2. Backend (Spring Boot)
```bash
cd backend
mvnw.cmd spring-boot:run     # Windows
./mvnw spring-boot:run       # Linux/macOS
```

### 3. Analytics (FastAPI)
```bash
cd analytics
python -m venv venv
venv\Scripts\activate        # Windows  (Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
python main.py
```

### 4. Frontend (Vite)
```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173**.

> 💡 **Atajo:** en Windows ejecuta `start.bat` (o `.\start.ps1`) para levantar los 4 servicios en ventanas separadas.

### Datos de prueba (seed)
El backend genera usuarios automáticamente al primer arranque:

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin` | `gearsof2` | ADMIN |
| `analyst` | `gearsof2` | ANALYST |
| `super_<planta>` | `gearsof2` | SUPERVISOR |
| `op_<planta>_<i>` | `gearsof2` | OPERATOR |

Para poblar la base con un dataset realista a gran escala:
```bash
python scripts/generate_dataset.py --seed 42
```

---

## ⚙️ Configuración (variables de entorno)

Copia cada `.env.example` a `.env` y ajusta los valores. `JWT_SECRET` **debe ser idéntico** en backend y analytics.

| Variable | Servicio | Descripción |
|---|---|---|
| `MONGO_URI` | Todos | Cadena de conexión a MongoDB |
| `BACKEND_PORT` | Backend | Puerto de la API (8080) |
| `JWT_SECRET` | Backend/Analytics | Secreto compartido HS256 (≥256 bits) |
| `JWT_EXPIRATION_MS` | Backend | TTL del token (86400000 ms) |
| `ANALYTICS_PORT` | Analytics | Puerto del microservicio (8000) |
| `DW_DB_NAME` | Analytics | Nombre del Data Warehouse (`sig_log_dw`) |
| `CORS_ORIGIN` | Analytics | Origen permitido (default `http://localhost:5173`) |
| `REQUIRE_AUTH` | Analytics | Exigir JWT en analytics (default `true`) |
| `VITE_API_URL` | Frontend | URL del backend (`http://localhost:8080/api`) |
| `VITE_ANALYTICS_URL` | Frontend | URL de analytics (`http://localhost:8000`) |

---

## 📊 ETL · Data Warehouse · Machine Learning

### ETL
Pipeline idempotente (full refresh) en `analytics/etl/`: `extract.py` lee la base operacional, `transform.py` limpia y enriquece, `load.py` construye `sig_log_dw`.

```bash
cd analytics && python -m etl.pipeline
```

### Data Warehouse (esquema en estrella)
- **Dimensiones**: `DIM_VEHICULO`, `DIM_OPERADOR`, `DIM_CLIENTE`, `DIM_RUTA`, `DIM_FECHA`, `DIM_HORA`, `DIM_ESTADO`, `DIM_CAUSA_RETRASO`.
- **Hechos**: `FACT_ENTREGA`, `FACT_COMBUSTIBLE`, `FACT_MANTENIMIENTO`.

### Machine Learning (modelos honestos)
| Modelo | Datos | Métricas reales |
|---|---|---|
| Costo de mantenimiento | `FACT_MANTENIMIENTO` | R²≈0.90, MAE≈120k MXN (84 vehículos) |
| Retraso de entregas | `FACT_ENTREGA` | MAE≈17 min, R²≈0.28 (24,000 registros) |
| Clusterización flota/rutas | DW | K-Means con interpretación de clusters |
| Diagnóstico de combustible | DW | Sin valores inventados; vehículos sin datos → `SIN_DATOS` |

Ningún modelo entrena con datos fabricados: si hay menos de 6 registros se reporta `model_trained=false` con la razón.

---

## 🧪 Pruebas

| Suite | Comando | Resultado |
|---|---|---|
| Backend (Spring + MongoDB) | `cd backend && mvnw.cmd test` | 6/6 |
| Analytics (pytest) | `cd analytics && python -m pytest tests -v` | 7/7 |

Las pruebas verifican, entre otros: no fuga de hashes bcrypt en `/api/users`, RBAC por rol, 401 sin token, honestidad de los modelos ML y manejo de `SIN_DATOS`.

---

## 🔌 API

### Backend (`/api`)
- `POST /auth/login`, `POST /auth/register`
- `GET|POST|PUT|DELETE /users`, `/vehicles`, `/operators`, `/clients`, `/routes`, `/plants`, `/deliveries`, `/fuel-records`, `/maintenance-records`, `/audit-logs`
- `POST /auth/logout`

### Analytics (`/api/analytics`) — requiere `Authorization: Bearer <JWT>`
- `GET /kmeans`, `GET /routes-kmeans`, `GET /pca`
- `GET /fuel-diagnostics`, `GET /maintenance-prediction`
- `POST /predict-delay`, `POST /train`, `GET /delay-model-status`
- `GET /operational-reports` (26 métricas con filtros por año/mes/planta/vehículo/operador/ruta/estado/incidente)
- `GET /routing/*` — optimización de rutas
- `GET /health` — sin autenticación

---

## 🛡️ Seguridad

- Passwords almacenados con **bcrypt**; el DTO `UserResponse` nunca serializa el hash.
- `JWT_SECRET` y `JWT_EXPIRATION_MS` se leen de variables de entorno (fallback solo para desarrollo local).
- CORS restringido al origen del frontend configurado.
- Todos los endpoints de analytics exigen JWT válido (`REQUIRE_AUTH=true`).
- Auditoría de operaciones vía `AuditLog`.

---

## 📚 Documentación

- [`REPORT.md`](REPORT.md) — Informe final de auditoría y cumplimiento (cambios, requisitos, problemas conocidos y cómo reproducir).
- [`backend/README.md`](backend/README.md) — Detalles del backend.
- [`frontend/README.md`](frontend/README.md) — Detalles del frontend.
- [`analytics/README.md`](analytics/README.md) — Detalles del microservicio de analytics.

---

## 🧑‍💻 Autor

[**KmsBismarck003**](https://github.com/KmsBismarck003)

## 📄 Licencia

Distribuido bajo la licencia [MIT](LICENSE).