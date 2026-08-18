/**
 * types.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Tipos compartidos del módulo de Login.
 *
 * Se centralizan aquí los contratos que cruzan componentes (formulario,
 * acceso rápido y hook de estado) para evitar dependencias circulares y
 * mantener una única fuente de verdad sobre las formas de los datos.
 */

/** Valores crudos del formulario de acceso (antes de validar). */
export interface LoginFormValues {
  username: string;
  password: string;
}

/** Errores de validación por campo. Un campo ausente significa "sin error". */
export interface LoginFormErrors {
  username?: string;
  password?: string;
}

/** Cuenta de demostración que aparece en el acceso rápido. */
export interface QuickAccessAccount {
  /** Identificador único usado como `key` en la lista. */
  id: string;
  /** Nombre legible del rol (ej. "Administrador"). */
  label: string;
  /** Usuario que se rellena en el formulario. */
  username: string;
  /** Contraseña que se rellena en el formulario. */
  password: string;
  /** Nota corta opcional mostrada junto al rol. */
  description?: string;
}