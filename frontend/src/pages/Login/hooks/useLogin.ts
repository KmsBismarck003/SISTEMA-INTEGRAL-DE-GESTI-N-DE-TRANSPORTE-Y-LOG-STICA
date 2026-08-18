/**
 * hooks/useLogin.ts
 * ────────────────────────────────────────────────────────────────────────────
 * Hook que concentra TODA la lógica del formulario de acceso.
 *
 * Mantiene la vista libre de lógica de negocio: el componente solo se
 * encarga de renderizar; este hook se encarga de:
 *
 *   1. Estado de los campos (usuario / contraseña) y su visibilidad.
 *   2. Validación básica (campos obligatorios).
 *   3. Llamada al servicio de autenticación (AuthContext.login).
 *   4. Mapeo de errores de API a mensajes legibles (config.mapAuthError).
 *   5. Relleno de credenciales desde el acceso rápido.
 *
 * Para entender el flujo completo ver: ../README.md
 */

import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { EMPTY_FORM_VALUES, LOGIN_COPY, mapAuthError } from '../config';
import type { LoginFormErrors, LoginFormValues } from '../types';

/** Opciones de configuración del hook. */
export interface UseLoginOptions {
  /** Se ejecuta después de un acceso exitoso (p. ej. redirigir al usuario). */
  onSuccess?: () => void;
}

/** Contrato público expuesto por el hook a los componentes de la vista. */
export interface UseLoginResult {
  values: LoginFormValues;
  errors: LoginFormErrors;
  /** Error general del servidor (se muestra en el alert superior). */
  formError: string | null;
  isSubmitting: boolean;
  showPassword: boolean;
  togglePassword: () => void;
  handleFieldChange: (
    field: keyof LoginFormValues,
  ) => (event: ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: (event: FormEvent) => void;
  /** Rellena usuario y contraseña (usado por el acceso rápido). */
  fillCredentials: (values: LoginFormValues) => void;
}

/** Valida que los campos obligatorios no estén vacíos. */
function validate(values: LoginFormValues): LoginFormErrors {
  const { usernameRequired, passwordRequired } = LOGIN_COPY.form.errors;
  const errors: LoginFormErrors = {};
  if (!values.username.trim()) {
    errors.username = usernameRequired;
  }
  if (!values.password) {
    errors.password = passwordRequired;
  }
  return errors;
}

export function useLogin(options: UseLoginOptions = {}): UseLoginResult {
  const { login } = useAuth();

  const [values, setValues] = useState<LoginFormValues>(EMPTY_FORM_VALUES);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  /** Actualiza un único campo del formulario y limpia sus errores. */
  const handleFieldChange =
    (field: keyof LoginFormValues) => (event: ChangeEvent<HTMLInputElement>) => {
      setValues((prev) => ({ ...prev, [field]: event.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      if (formError) setFormError(null);
    };

  /** Envía el formulario: valida → autentica → redirige o muestra error. */
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError(null);

    if (nextErrors.username || nextErrors.password) return;

    setIsSubmitting(true);
    try {
      await login(values.username.trim(), values.password);
      options.onSuccess?.();
    } catch (error) {
      setFormError(mapAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Rellena credenciales y limpia errores (acceso rápido). */
  const fillCredentials = (creds: LoginFormValues) => {
    setValues(creds);
    setErrors({});
    setFormError(null);
  };

  const togglePassword = () => setShowPassword((prev) => !prev);

  return {
    values,
    errors,
    formError,
    isSubmitting,
    showPassword,
    togglePassword,
    handleFieldChange,
    handleSubmit,
    fillCredentials,
  };
}