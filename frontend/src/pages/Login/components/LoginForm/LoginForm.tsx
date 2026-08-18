/**
 * components/LoginForm/LoginForm.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Formulario de acceso (contenido principal de la tarjeta derecha).
 *
 * Componente de presentación: NO contiene lógica de negocio. Recibe el
 * estado y los manejadores desde `hooks/useLogin` (ver LoginPage.tsx) y se
 * limita a renderizar campos, errores y el botón de envío.
 */
import React from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';
import type { UseLoginResult } from '../../hooks/useLogin';
import { LOGIN_COPY } from '../../config';
import './LoginForm.css';

interface LoginFormProps {
  /** Estado y acciones del formulario, expuestos por useLogin(). */
  form: UseLoginResult;
}

export const LoginForm: React.FC<LoginFormProps> = ({ form }) => {
  const copy = LOGIN_COPY.form;

  return (
    <div className="login__form">
      {/* Encabezado */}
      <div className="login__form-heading">
        <p className="login__form-eyebrow">{copy.eyebrow}</p>
        <h2 className="login__form-title">
          {copy.titlePrefix} <em>{copy.titleAccent}</em>
        </h2>
        <p className="login__form-subtitle">{copy.subtitle}</p>
      </div>

      {/* Error general del servidor */}
      {form.formError && (
        <div className="login__alert" role="alert">
          <AlertCircle size={15} className="login__alert-icon" />
          <span>{form.formError}</span>
        </div>
      )}

      <form className="login__fields" onSubmit={form.handleSubmit} noValidate>
        {/* Usuario */}
        <div className="login__field">
          <label className="login__label" htmlFor="login-username">
            {copy.usernameLabel}
          </label>
          <div className="login__control">
            <User size={15} strokeWidth={1.75} className="login__control-icon" />
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              className={`login__input ${form.errors.username ? 'login__input--error' : ''}`}
              placeholder={copy.usernamePlaceholder}
              value={form.values.username}
              onChange={form.handleFieldChange('username')}
              disabled={form.isSubmitting}
              aria-invalid={Boolean(form.errors.username)}
            />
          </div>
          {form.errors.username && (
            <p className="login__field-error">{copy.errors.usernameRequired}</p>
          )}
        </div>

        {/* Contraseña */}
        <div className="login__field">
          <label className="login__label" htmlFor="login-password">
            {copy.passwordLabel}
          </label>
          <div className="login__control">
            <Lock size={15} strokeWidth={1.75} className="login__control-icon" />
            <input
              id="login-password"
              type={form.showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`login__input login__input--password ${form.errors.password ? 'login__input--error' : ''}`}
              placeholder={copy.passwordPlaceholder}
              value={form.values.password}
              onChange={form.handleFieldChange('password')}
              disabled={form.isSubmitting}
              aria-invalid={Boolean(form.errors.password)}
            />
            <button
              type="button"
              className="login__control-action"
              onClick={form.togglePassword}
              disabled={form.isSubmitting}
              aria-label={form.showPassword ? copy.hidePassword : copy.showPassword}
              title={form.showPassword ? copy.hidePassword : copy.showPassword}
            >
              {form.showPassword ? (
                <EyeOff size={15} strokeWidth={1.75} />
              ) : (
                <Eye size={15} strokeWidth={1.75} />
              )}
            </button>
          </div>
          {form.errors.password && (
            <p className="login__field-error">{copy.errors.passwordRequired}</p>
          )}
        </div>

        {/* Envío */}
        <button
          type="submit"
          className="login__submit"
          disabled={form.isSubmitting}
          aria-busy={form.isSubmitting}
        >
          {form.isSubmitting ? (
            <>
              <span className="login__spinner" aria-hidden="true" />
              <span>{copy.submitLoading}</span>
            </>
          ) : (
            <>
              <span>{copy.submitIdle}</span>
              <ArrowRight size={15} strokeWidth={2} className="login__submit-arrow" />
            </>
          )}
        </button>
      </form>

      {/* Ayuda */}
      <p className="login__help">{copy.helpText}</p>
    </div>
  );
};

export default LoginForm;