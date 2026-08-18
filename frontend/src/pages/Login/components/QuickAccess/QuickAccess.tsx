/**
 * components/QuickAccess/QuickAccess.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Acceso rápido a cuentas de demostración.
 *
 * Muestra los roles disponibles del sistema; al hacer clic rellena el
 * formulario con sus credenciales. Es una ayuda exclusiva de desarrollo:
 * en producción este bloque puede ocultarse (ver config.ts y README.md).
 */
import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import type { LoginFormValues, QuickAccessAccount } from '../../types';
import { LOGIN_COPY, QUICK_ACCESS_ACCOUNTS } from '../../config';
import './QuickAccess.css';

interface QuickAccessProps {
  /** Callback que recibe las credenciales a rellenar. */
  onSelect: (credentials: LoginFormValues) => void;
  /** Desactiva la interacción mientras se envía el formulario. */
  disabled?: boolean;
}

export const QuickAccess: React.FC<QuickAccessProps> = ({ onSelect, disabled = false }) => {
  const copy = LOGIN_COPY.quickAccess;

  /** Maneja la selección y limpia el foco para que no quede colgado. */
  const handleSelect = (account: QuickAccessAccount) => (event: React.MouseEvent) => {
    (event.currentTarget as HTMLButtonElement).blur();
    onSelect({ username: account.username, password: account.password });
  };

  return (
    <section className="login__quickaccess">
      <div className="login__quickaccess-head">
        <Sparkles size={12} strokeWidth={1.75} className="login__quickaccess-icon" />
        <h3 className="login__quickaccess-title">{copy.title}</h3>
      </div>

      <ul className="login__quickaccess-list">
        {QUICK_ACCESS_ACCOUNTS.map((account) => (
          <li key={account.id}>
            <button
              type="button"
              className="login__quickaccess-item"
              onClick={handleSelect(account)}
              disabled={disabled}
              title={copy.note}
            >
              <span className="login__quickaccess-text">
                <span className="login__quickaccess-label">{account.label}</span>
                <span className="login__quickaccess-user">
                  {account.username}
                  {account.description ? (
                    <span className="login__quickaccess-dot" aria-hidden="true" />
                  ) : null}
                </span>
              </span>
              <span className="login__quickaccess-action">
                {copy.action}
                <ArrowUpRight size={12} strokeWidth={1.75} />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p className="login__quickaccess-note">{copy.note}</p>
    </section>
  );
};

export default QuickAccess;