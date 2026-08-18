# Módulo de Login

Pantalla de acceso de SIG-LOG. Diseñada como un **módulo autocontenido**: toda
la lógica, estilos y componentes viven dentro de esta carpeta, sin tocar el
resto de la aplicación (el resto del proyecto solo importa la vista por el
barrel `index.ts`).

---

## Estructura

```
src/pages/Login/
├── index.ts                 # Barrel: importación pública del módulo
├── LoginPage.tsx            # Vista: compone el layout y orquesta la lógica
├── LoginPage.css            # Estilos del layout (2 columnas, tarjeta, responsive)
├── types.ts                 # Contratos de datos compartidos
├── config.ts                # Textos de UI + cuentas demo + mapeo de errores
├── hooks/
│   └── useLogin.ts          # Toda la lógica del formulario (estado, validación, auth)
├── components/
│   ├── BrandMark/           # Isotipo (SVG de la ruta logística)
│   ├── Wordmark/            # Logotipo = isotipo + texto "SIG-LOG"
│   ├── BrandPanel/          # Columna de marca (solo pantallas amplias)
│   ├── LoginForm/           # Formulario de acceso (presentación pura)
│   └── QuickAccess/         # Cuentas de demostración
└── README.md                # Este documento
```

Cada componente tiene su hoja de estilos junto a él
(`components/LoginForm/LoginForm.css`, etc.). El prefijo `login__` en los
selectores evita colisiones con el resto de la aplicación.

---

## Cómo leer el flujo

```
LoginPage.tsx
│  ├─ usa useLocation/useNavigate  → redirige tras autenticarse
│  ├─ usa useLogin()               → toda la lógica del formulario
│  ├─ <BrandPanel />               → columna visual (sin lógica)
│  ├─ <LoginForm form={...} />     → solo renderiza (presentación)
│  └─ <QuickAccess onSelect=... /> → rellena credenciales demo
│
useLogin.ts
│  ├─ valida campos obligatorios
│  ├─ llama AuthContext.login(username, password)
│  ├─ mapAuthError(error)  → mensaje legible (config.ts)
│  └─ onSuccess()          → navega a la ruta de origen
```

**Principio rector:** los componentes de la carpeta `components/` son de
presentación pura; **no** contienen llamadas a API, estados propios ni
`useAuth`. Toda la lógica está en `hooks/useLogin.ts`. Esto permite reutilizar
la vista o cambiarla de sitio sin reescribir comportamiento.

---

## Decisiones de diseño

El objetivo era que la pantalla se sintiera **hecha a mano y premium**, y no
como un login genérico generado por IA. Para lograrlo:

- **Layout asimétrico** de dos columnas (marca + formulario), en lugar del típico
  "tarjeta centrada sobre un degradado".
- **Contraste tipográfico**: Inter (UI) + Fraunces (serif editorial) solo en
  titulares clave, con palabras en *itálica* como acento. La fuente se importa
  en `src/index.css` (token `--font-display`).
- **Paleta contenida**: el panel de marca usa un azul-noche profundo fijo
  (independiente del tema); el formulario usa los tokens de tema existentes
  (`--bg-*`, `--text-*`, `--border-*`, `--accent`), así que se adapta
  automáticamente a claro/oscuro.
- **Detalles discretos**: rejilla técnica enmascarada, hairline de separación,
  arrow que se desplaza en hover, animaciones de entrada cortas y sin exceso.
- **Acceso rápido como lista**, no como grid de botones: cada rol muestra su
  usuario en monoespaciada y una acción "Usar".

> En producción, si no se desea exponer las cuentas de demostración, basta con
> no renderizar `<QuickAccess />` en `LoginPage.tsx` o quitar las entradas de
> `QUICK_ACCESS_ACCOUNTS` en `config.ts`.

---

## Guía rápida de mantenimiento

| Quiero cambiar...                       | Dónde                                   |
| --------------------------------------- | --------------------------------------- |
| Textos visibles (títulos, placeholders) | `config.ts` → `LOGIN_COPY`              |
| Cuentas de demostración                 | `config.ts` → `QUICK_ACCESS_ACCOUNTS`   |
| Mensajes de error de la API             | `config.ts` → `mapAuthError()`          |
| Reglas de validación del formulario     | `hooks/useLogin.ts` → `validate()`      |
| Colores del panel de marca              | `components/BrandPanel/BrandPanel.css`  |
| Colores del formulario (tema claro/osc.)| tokens globales en `src/index.css`      |
| Tipografías                             | `src/index.css` (import + `--font-*`)   |
| Punto de corte responsive                | `LoginPage.css` / `BrandPanel.css` (899px) |
| Isotipo / logotipo                      | `components/BrandMark` / `components/Wordmark` |

---

## Consideraciones técnicas

- **Tipado**: todo el módulo está tipado en TypeScript; los contratos entre
  componente y hook son interfaces explícitas (`UseLoginResult`,
  `LoginFormValues`, …).
- **Accesibilidad**: campos con `label` asociado, `aria-invalid`, `aria-busy`,
  `role="alert"` para errores, botón de visibilidad con `aria-label`.
- **Estilos**: CSS plano y autocontenido por componente (sin Tailwind dentro
  del módulo) para que el login sea fácil de mover o re-skin sin depender de
  la cadena de utilidades.
- **Compatibilidad con la navegación**: mantiene el contrato anterior: la ruta
  `/login` importa el default de este módulo desde `App.tsx` sin cambios.