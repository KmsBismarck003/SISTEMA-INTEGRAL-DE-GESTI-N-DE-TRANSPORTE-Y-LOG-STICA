/**
 * LoginPage.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Vista de Login — composición de la pantalla completa.
 *
 * Responsabilidades de este archivo (y solo estas):
 *   1. Resolver la redirección tras un acceso exitoso (ruta de origen).
 *   2. Orquestar el layout: panel de marca + tarjeta de formulario.
 *   3. Conectar el hook de lógica (useLogin) con los componentes.
 *
 * El detalle visual de cada pieza vive en:
 *   - components/BrandPanel   → columna de identidad (izquierda).
 *   - components/LoginForm    → formulario de acceso.
 *   - components/QuickAccess  → cuentas de demostración.
 *
 * Para el mapa completo del módulo ver: ./README.md
 */
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLogin } from './hooks/useLogin';
import BrandPanel from './components/BrandPanel/BrandPanel';
import LoginForm from './components/LoginForm/LoginForm';
import QuickAccess from './components/QuickAccess/QuickAccess';
import Wordmark from './components/Wordmark/Wordmark';
import './LoginPage.css';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Ruta a la que el usuario intentaba acceder antes de ser redirigido
  // al login (ver ProtectedRoute). Por defecto, el dashboard.
  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';

  const form = useLogin({
    onSuccess: () => navigate(redirectTo, { replace: true }),
  });

  return (
    <div className="login">
      {/* Columna de marca (se oculta en pantallas pequeñas) */}
      <BrandPanel />

      {/* Zona del formulario */}
      <main className="login__main">
        <div className="login__card">
          {/* Marca compacta, visible solo en móvil */}
          <header className="login__mobile-brand">
            <Wordmark tone="theme" />
          </header>

          <LoginForm form={form} />

          <QuickAccess
            onSelect={form.fillCredentials}
            disabled={form.isSubmitting}
          />
        </div>
      </main>
    </div>
  );
};

export default LoginPage;