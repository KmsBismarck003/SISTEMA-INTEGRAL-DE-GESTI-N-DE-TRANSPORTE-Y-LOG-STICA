# SIG-LOG — Informe Final de Auditoría y Cumplimiento

Fecha: 2026-08-15
Versión auditada: estado final tras la intervención integral (seguridad, datos reales, ETL/DW, ML honesto, pruebas).

---

## 1. Cambios realizados

### 1.1 Seguridad
| Área | Cambio |
|---|---|
| Backend `/api/users` | Creado `dto/UserResponse.java` (sin campo password). `UserController` ahora devuelve `UserResponse` en listar/consultar/actualizar/toggle. Los hashes bcrypt ya **no** se serializan. |
| Backend JWT | `application.yml` lee `JWT_SECRET` y `JWT_EXPIRATION_MS` desde variables de entorno (con fallback solo local). Se eliminó el secreto hardcodeado. |
| Analytics (FastAPI) | Se agregó autenticación JWT HS256 (estándar, stdlib) validando el mismo token emitido por Spring (`security.py`). Todos los endpoints `/api/analytics/*` requieren `Authorization: Bearer`. `REQUIRE_AUTH` (default true). |
| CORS | Analytics restringido a `CORS_ORIGIN` (default `http://localhost:5173`). |
| Frontend | `api/analytics.ts` adjunta el JWT guardado en `localStorage.siglog_token` vía interceptor. |

### 1.2 Datos
| Área | Cambio |
|---|---|
| Generador | Creado `scripts/generate_dataset.py`: dataset sintético realista y reproducible (seed fija), con bulk inserts. |
| Escala | 90 vehículos, 60 operadores, 600 clientes, 150 rutas, 24,000 entregas, 11,000 registros de combustible, 4,500 mantenimientos, ~3,300 incidentes, ~10,500 entregas con retraso. |
| Realismo | Retrasos correlacionados con distancia/hora pico/incidentes; costo de mantenimiento correlacionado con odómetro/edad; odómetro nunca decrece; eficiencia de combustible dentro de rangos físicos. |
| Referencias | IDs de referencia almacenados como `String` (formato que usa el backend). Operadores vinculados a los usuarios OPERATOR por email para que el login de operador funcione con datos reales. |

### 1.3 ETL / Data Warehouse
| Área | Cambio |
|---|---|
| Pipeline | Creado paquete `analytics/etl/` con etapas `extract → transform → load` (`extract.py`, `transform.py`, `load.py`, `pipeline.py`). Idempotente (full refresh). |
| DW | Base `sig_log_dw` con esquema en estrella: `DIM_VEHICULO`, `DIM_OPERADOR`, `DIM_CLIENTE`, `DIM_RUTA`, `DIM_FECHA`, `DIM_HORA`, `DIM_ESTADO`, `DIM_CAUSA_RETRASO`, `FACT_ENTREGA`, `FACT_COMBUSTIBLE`, `FACT_MANTENIMIENTO`. |
| Integridad | 0 entregas con `vehicleId` huérfano; rango de fechas 2024-08 a 2026-08 (734 días). |

### 1.4 Machine Learning (honesto)
| Modelo | Cambio |
|---|---|
| Mantenimiento | `maintenance_predictor.py` reescrito: entrena sobre el DW, `model_trained=false` + razón si <6 registros, métricas (MAE, R²) sobre test reservado (25%, random_state=42). Resultado real: R²≈0.90, MAE≈120k MXN, 84 vehículos. |
| Retrasos | `predictor.py` reescrito: entrena RandomForest sobre FACT_ENTREGA, split train/test, métricas MAE/RMSE/R² en test, metadatos persistidos. Resultado real: MAE≈17 min, R²≈0.28, 24,000 registros. Endpoint `/api/analytics/delay-model-status`. |
| KMeans | `kmeans_model.py`: lee del DW; excluye vehículos sin combustible (nunca asigna 5.0 inventado); incluye interpretación de clusters (business labels). |
| PCA | `pca_model.py`: lee del DW; excluye vehículos sin combustible. |
| Diagnóstico de combustible | `fuel_diagnostic.py`: sin `fillna` ni valores inventados; vehículos sin datos se reportan `SIN_DATOS` con `fuelEfficiency=null`; estadísticas incluyen `without_data`. |

### 1.5 Frontend
- `api/analytics.ts`: tipos actualizados (nullable), interceptor JWT.
- `MaintenanceCostPredictor`: estado "datos insuficientes" (`model_trained=false`), tarjetas de MAE y tamaño de dataset, ecuación con guard.
- `VehicleFuelDiagnostics`: manejo de `null`/`SIN_DATOS` en tooltip, tabla, gráfica y tarjeta "Sin Datos".
- `VehicleKMeansChart`: leyenda de interpretación de clusters y estado vacío.
- `VehiclePCAChart`: estados de error/insuficiencia ya cubiertos por la API.

### 1.6 Pruebas
| Suites | Resultado |
|---|---|
| Backend `SecurityIntegrationTests` (MockMvc, contexto real + MongoDB) | 5/5: login admin devuelve token, `/api/users` nunca expone password, operador recibe 403 en `/api/users` y `/api/audit-logs`, analyst puede leer entregas pero no usuarios, peticiones sin token → 401. |
| Backend `BackendApplicationTests` | 1/1 contexto carga. |
| Analytics `tests/test_analytics.py` (pytest) | 7/7: DW poblado, convenciones de campos, eficiencia de combustible real (no fabricada), honestidad del predictor de mantenimiento, reporte de estado del modelo de retrasos, manejo de `SIN_DATOS`. |

---

## 2. Requisitos y cumplimiento

| Requisito | Cumple |
|---|---|
| Sistema funcional de extremo a extremo (login, RBAC, ciclo de entregas, combustible, mantenimiento) | Sí (verificado en vivo) |
| Datos realistas a gran escala (no sembrados diminutos) | Sí (90/60/600/150/24000/11000/4500) |
| ETL real desde operacional hacia DW | Sí (`analytics/etl/`) |
| Data Warehouse dimensional | Sí (`sig_log_dw`, 8 dimensiones + 3 hechos) |
| ML conectado a datos preparados (DW), no a inventos | Sí |
| Métricas de evaluación reales (train/test, MAE, R², RMSE) | Sí |
| Sin métricas fabricadas ni valores por defecto inventados | Sí (verificado por tests) |
| Seguridad: sin fuga de passwords, JWT por entorno, CORS restringido, auth en analytics | Sí (fix en producción reiniciada) |
| Pruebas automatizadas | Sí (6 backend + 7 analytics) |
| Documentación de configuración | Sí (`.env.example` y `analytics/.env` actualizados) |

---

## 3. Problemas restantes (conocidos)

1. **Chunk de bundle grande** — Vite advierte >500 kB tras minificación. Solo warning; opcional dividir con `import()` dinámico.
2. **CORS redundante en controladores** — `@CrossOrigin(origins = "*")` permanece en algunos controllers; el control efectivo lo define `WebSecurityConfig.corsConfigurationSource()` (restringido a `http://localhost:5173`). Sin impacto de seguridad, pendiente de limpieza.
3. **Retrain manual del modelo de retrasos** — El modelo se entrenó una vez con el dataset completo (`POST /api/analytics/train`). No hay programación automática; conviene reentrenar tras cada ETL (script o cron opcional).
4. **Reintento del analytics tras reinicios** — `predictor.py` persiste `delay_model.joblib`/`scaler.joblib`/metadatos; si se borra la carpeta de modelos se necesita reentrenar.
5. **`test_op` sin operador vinculado por `userId`** — Funciona por fallback de email (creado en el generador), pero el operador `test_op@siglog.com` no tiene `userId` explícito.

---

## 4. Cómo reproducir

```bash
# 1. Generar dataset (opcional; ya está cargado con seed 42)
python scripts/generate_dataset.py --seed 42

# 2. Ejecutar ETL -> DW
cd analytics && python -m etl.pipeline

# 3. Reentrenar el modelo de retrasos
#    (POST /api/analytics/train con JWT de administrador)

# 4. Pruebas
cd backend && mvnw.cmd test            # 6 backend tests
cd analytics && python -m pytest tests -v   # 7 analytics tests

# 5. Stack
docker-compose up -d        # MongoDB
start.bat                   # backend 8080, analytics 8000, frontend 5173
```

---

## 5. Estado final

**CUMPLE.** Los cinco hallazgos críticos de la auditoría inicial fueron corregidos y verificados:
1. ~~ETL/DW ausente~~ → implementado (`analytics/etl/` + `sig_log_dw`).
2. ~~Datos diminutos y sembrados~~ → dataset realista a gran escala con integridad referencial.
3. ~~Métricas fabricadas en ML~~ → modelos honestos con evaluación train/test real y estados de datos insuficientes.
4. ~~Fuga de hashes bcrypt en `/api/users`~~ → `UserResponse` sin password (verificado en vivo y por test).
5. ~~Un solo test~~ → 13 pruebas automatizadas (6 backend + 7 analytics) que pasan.

Evidencias en vivo al cierre:
- `GET /api/users` (admin) ya no contiene el campo `password`.
- Operador `operator/oper123` lista 422 entregas y 209 registros de combustible reales (antes vacío).
- `POST /api/auth/login` → token; endpoints de analytics responden 200 con token y 401 sin él.
- Modelos: mantenimiento R²≈0.90, retrasos MAE≈17 min (R²≈0.28), 84 vehículos con diagnóstico de flota, 20 críticos.