# SIG-LOG Backend — Spring Boot API

API REST del Sistema Integral de Gestión de Transporte y Logística. Implementa autenticación JWT, RBAC por rol y la lógica de negocio completa (vehículos, entregas, combustible, mantenimiento, rutas y optimización).

## 🧰 Stack

- **Java 21** · **Spring Boot 4.1**
- Spring Security + JJWT 0.11.5 (autenticación y RBAC)
- Spring Data MongoDB (operacional `sig_log`)
- Lombok, Jackson, Bean Validation

## 📦 Módulos principales

```
com.siglog
├── BackendApplication.java     # Punto de entrada
├── config/
│   └── DatabaseSeeder.java     # Seeds de usuarios por rol + datos base
├── controllers/                # Capa REST (/api/auth, /api/users, /api/vehicles, ...)
├── services/                   # Lógica de negocio y repositorios
├── dto/                        # DTOs de entrada/salida (UserResponse sin password)
├── domain/                     # Entidades MongoDB (User, Vehicle, Delivery, FuelRecord...)
├── repositories/               # Acceso a datos
├── security/                   # WebSecurityConfig, filtro JWT, entry point, UserDetails
├── exception/                  # Manejo global de errores (ApiError, GlobalExceptionHandler)
└── routing/                    # Optimización de rutas
    ├── api/RoutingController   # Endpoints /api/routing/*
    ├── application/            # Servicio de aplicación
    ├── domain/                 # Recomendaciones y alternativas de ruta
    ├── optimization/           # Scorer multi-criterio (LogisticsRouteScorer)
    ├── providers/              # OSRMRoutingProvider (OSRM + Nominatim)
    └── persistence/            # Repository de recomendaciones
```

## 🔑 Endpoints principales (`/api`)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | Inicia sesión y devuelve JWT |
| POST | `/auth/register` | Registra usuario |
| POST | `/auth/logout` | Cierra sesión |
| GET/POST | `/users` | Listar/crear usuarios (solo ADMIN) |
| GET/PUT/DELETE | `/users/{id}` | Consultar/actualizar/eliminar usuario |
| GET/POST/PUT/DELETE | `/vehicles`, `/operators`, `/clients`, `/routes`, `/plants` | CRUD de recursos operacionales |
| GET/POST/PUT/DELETE | `/deliveries`, `/fuel-records`, `/maintenance-records` | Ciclo de entregas, combustible y mantenimiento |
| GET | `/audit-logs` | Registro de auditoría (solo ADMIN) |

## 🛡️ Seguridad

- **RBAC**: `ADMIN`, `ANALYST`, `SUPERVISOR`, `OPERATOR`.
- Passwords en **bcrypt**; `UserResponse` (DTO) excluye el hash de la serialización.
- `JWT_SECRET` y `JWT_EXPIRATION_MS` desde variables de entorno (`application.yml` usa `${JWT_SECRET:...}` y `${JWT_EXPIRATION_MS:...}`).
- `WebSecurityConfig` define `corsConfigurationSource()` restringido al origen del frontend.

## 🚀 Ejecución

```bash
# Requiere MongoDB corriendo (docker compose up -d en la raíz)
cd backend
mvnw.cmd spring-boot:run     # Windows
./mvnw spring-boot:run       # Linux/macOS
```

Servicio disponible en **http://localhost:8080** (la API bajo `/api`).

## ⚙️ Configuración

| Variable | Default | Descripción |
|---|---|---|
| `MONGO_URI` | `mongodb://localhost:27017/sig_log` | Conexión a MongoDB |
| `JWT_SECRET` | (solo dev) | Secreto HS256 compartido con analytics |
| `JWT_EXPIRATION_MS` | `86400000` | TTL del token |
| `ROUTING_ENABLED` | `true` | Habilita optimización de rutas |
| `OSRM_URL` | `https://router.project-osrm.org` | Servidor OSRM |
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | Geocodificación |

## 🧪 Pruebas

```bash
mvnw.cmd test
```

Suites:
- `BackendApplicationTests` — el contexto de Spring carga correctamente.
- `SecurityIntegrationTests` — login admin, RBAC (operador 403, analyst sin acceso a usuarios), 401 sin token y **verificación de que `/api/users` nunca expone el campo `password`**.