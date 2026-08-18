# SIG-LOG Frontend — React SPA

Interfaz de usuario del Sistema Integral de Gestión de Transporte y Logística. SPA construida con React 19, TypeScript, Vite 8 y Tailwind CSS 4, con dashboards especializados por rol, mapas Leaflet y gráficas Recharts.

## 🧰 Stack

- **React 19** · **TypeScript 6** · **Vite 8**
- Tailwind CSS 4 (`@tailwindcss/vite`)
- React Router 7 (protección de rutas por rol)
- Recharts (gráficas), Leaflet (mapas), lucide-react (íconos)
- jspdf + jspdf-autotable (exportar PDF), xlsx (exportar Excel), html-to-image
- axios (clientes HTTP con interceptor JWT), oxlint (lint)

## 📁 Estructura

```
src
├── main.tsx / App.tsx        # Bootstrap, providers, rutas y guardas
├── context/                  # AuthContext (JWT en localStorage), ThemeContext
├── api/                      # axios.ts (interceptor), analytics.ts (JWT + tipos nullable)
├── pages/
│   ├── Login/                # Autenticación
│   ├── Dashboard.tsx         # Shell protegido según rol
│   └── dashboards/
│       ├── admin/            # AdminDashboard, UsersTab, AuditLogsTab
│       ├── analyst/          # Análisis, ML, reportes
│       ├── supervisor/       # Supervisión de operaciones
│       └── operator/         # Entregas, combustible, mantenimiento del operador
├── components/               # charts/, dashboard/, layout/, ui/, ProtectedRoute, ErrorBoundary
├── hooks/ · services/ · types/ · utils/
└── assets/
```

## 🚀 Ejecución

```bash
cd frontend
npm install
npm run dev
```

Disponible en **http://localhost:5173**.

## 📜 Scripts

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo (HMR) |
| `npm run build` | `tsc -b && vite build` (producción) |
| `npm run lint` | Oxlint |
| `npm run preview` | Previsualiza el build de producción |

## ⚙️ Configuración

Copia `.env.example` a `.env`:

| Variable | Default | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/api` | URL de la API Spring Boot |
| `VITE_ANALYTICS_URL` | `http://localhost:8000` | URL del microservicio de analytics |

## 🔐 Autenticación

- El JWT se guarda en `localStorage.siglog_token`.
- `api/axios.ts` adjunta el token en cada petición.
- `api/analytics.ts` incluye el token (Bearer) para los endpoints del microservicio de analytics.
- `ProtectedRoute` redirige a `/login` cuando no hay sesión y aplica el acceso por rol.