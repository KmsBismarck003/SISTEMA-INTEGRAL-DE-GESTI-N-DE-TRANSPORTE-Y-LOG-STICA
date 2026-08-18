/**
 * index.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Punto de entrada del módulo de Login.
 *
 * Permite importar la vista como `import LoginPage from './pages/Login'`
 * manteniendo el resto del proyecto sin cambios, aunque internamente el
 * módulo esté fragmentado en componentes, estilos y lógica.
 */
export { LoginPage as default, LoginPage } from './LoginPage';
export { useLogin } from './hooks/useLogin';
export type { UseLoginOptions, UseLoginResult } from './hooks/useLogin';
export type {
  LoginFormValues,
  LoginFormErrors,
  QuickAccessAccount,
} from './types';