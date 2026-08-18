/**
 * config.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Configuración y textos del módulo de Login.
 *
 * Agrupa todo lo que un editor de contenido (no necesariamente
 * programador) puede querer cambiar sin tocar la lógica: textos de la
 * interfaz, cuentas de demostración y el mapeo de errores de la API.
 */

import type { LoginFormValues, QuickAccessAccount } from './types';

/**
 * Cuentas de demostración. Cada entrada rellena el formulario al hacer
 * clic en el bloque de "Acceso rápido". NO deben usarse en producción
 * como mecanismo de acceso; son exclusivamente una ayuda de desarrollo.
 */
export const QUICK_ACCESS_ACCOUNTS: QuickAccessAccount[] = [
  {
    id: 'admin',
    label: 'Administrador',
    username: 'admin',
    password: 'gearsof2',
    description: 'Control total del sistema',
  },
  {
    id: 'supervisor',
    label: 'Supervisor',
    username: 'super_planta_toluca',
    password: 'gearsof2',
    description: 'Operación de planta',
  },
  {
    id: 'operator',
    label: 'Operador',
    username: 'op_planta_toluca_1',
    password: 'gearsof2',
    description: 'Entregas y unidades',
  },
  {
    id: 'analyst',
    label: 'Analista',
    username: 'analyst',
    password: 'gearsof2',
    description: 'Reportes y KPI',
  },
];

/**
 * Textos visibles de la pantalla. Centralizarlos permite ajustar redacción
 * desde un único lugar, sin buscar dentro de la lógica de componentes.
 */
export const LOGIN_COPY = {
  brand: {
    eyebrow: 'Plataforma de gestión logística',
    headlineTop: 'Logística operativa',
    headlineAccent: 'unificada.',
    paragraph:
      'Gestión integral de flotas, operadores, rutas y entregas con análisis en tiempo real.',
    features: [
      { title: 'Flota en tiempo real', body: 'Ubicación y estado de cada unidad' },
      { title: 'Rutas optimizadas', body: 'Planeación y monitoreo de recorridos' },
      { title: 'Analítica predictiva', body: 'Costo, mantenimiento y combustible' },
    ],
    footerLeft: 'Sistema Integral de Gestión Logística',
    footerRight: 'Acceso controlado',
  },
  form: {
    eyebrow: 'Acceso restringido',
    titlePrefix: 'Bienvenido de',
    titleAccent: 'nuevo',
    subtitle: 'Ingresa tus credenciales para continuar con la plataforma.',
    usernameLabel: 'Usuario',
    usernamePlaceholder: 'Ingresa tu usuario',
    passwordLabel: 'Contraseña',
    passwordPlaceholder: '••••••••',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    submitIdle: 'Iniciar sesión',
    submitLoading: 'Verificando…',
    helpText: '¿Problemas para acceder? Contacta al administrador del sistema.',
    errors: {
      usernameRequired: 'Ingresa tu usuario.',
      passwordRequired: 'Ingresa tu contraseña.',
      network: 'No se pudo conectar con el servidor.',
      unavailable: 'El servidor aún no está disponible. Inténtalo de nuevo en unos segundos.',
      default: 'Credenciales incorrectas. Verifica usuario y contraseña.',
    },
  },
  quickAccess: {
    title: 'Cuentas de demostración',
    note: 'Se completan automáticamente al seleccionar un rol.',
    action: 'Usar',
  },
} as const;

/**
 * Convierte un error lanzado por el servicio de autenticación en un mensaje
 * legible para el usuario. Prioriza el mensaje devuelto por la API y usa
 * fallbacks controlados:
 *   - Errores de red         → mensaje de conexión.
 *   - 404 / 5xx              → servicio aún no disponible (p. ej. mientras
 *                             Spring Boot arranca y responde 404).
 *   - Cualquier otro caso    → credenciales inválidas.
 */
export function mapAuthError(error: unknown): string {
  const err = error as {
    response?: { status?: number; data?: { message?: string } };
    message?: string;
  };

  if (err.response?.data?.message) return err.response.data.message;
  if (err.message === 'Network Error') return LOGIN_COPY.form.errors.network;

  const status = err.response?.status;
  if (status !== undefined && (status === 404 || status >= 500)) {
    return LOGIN_COPY.form.errors.unavailable;
  }

  return LOGIN_COPY.form.errors.default;
}

/** Valores iniciales del formulario. */
export const EMPTY_FORM_VALUES: LoginFormValues = {
  username: '',
  password: '',
};