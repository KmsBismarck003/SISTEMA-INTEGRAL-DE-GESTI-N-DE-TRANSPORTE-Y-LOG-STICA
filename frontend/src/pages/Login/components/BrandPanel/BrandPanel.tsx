/**
 * components/BrandPanel/BrandPanel.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Panel de marca (columna izquierda del Login).
 *
 * Es una pieza puramente visual y decorativa:
 *   - Cabecera: logotipo SIG-LOG.
 *   - Cuerpo: propuesta de valor con tipografía editorial (serif).
 *   - Pie: datos de contexto (copyright / nota de acceso).
 *
 * Se oculta en pantallas pequeñas (ver BrandPanel.css); el contenido de
 * marca en móvil lo aporta el header compacto de LoginPage.
 */
import React from 'react';
import { LineChart, Route, Truck } from 'lucide-react';
import Wordmark from '../Wordmark/Wordmark';
import { LOGIN_COPY } from '../../config';
import './BrandPanel.css';

/** Icono ligado a cada feature listada en el panel. */
const FEATURE_ICONS = [Truck, Route, LineChart] as const;

export const BrandPanel: React.FC = () => {
  const copy = LOGIN_COPY.brand;
  const year = new Date().getFullYear();

  return (
    <aside className="login__brand" aria-hidden="true">
      {/* Capa de textura sutil (rejilla técnica), ver BrandPanel.css */}
      <span className="login__brand-grid" />

      {/* Cabecera */}
      <header className="login__brand-header">
        <Wordmark tone="light" />
      </header>

      {/* Propuesta de valor */}
      <div className="login__brand-body">
        <p className="login__brand-eyebrow">{copy.eyebrow}</p>

        <h1 className="login__brand-headline">
          {copy.headlineTop}
          <br />
          <em>{copy.headlineAccent}</em>
        </h1>

        <p className="login__brand-paragraph">{copy.paragraph}</p>

        {/* Lista de capacidades */}
        <ul className="login__brand-features">
          {copy.features.map((feature, index) => {
            const Icon = FEATURE_ICONS[index];
            return (
              <li key={feature.title} className="login__brand-feature">
                <span className="login__brand-feature-icon">
                  <Icon size={14} strokeWidth={1.75} />
                </span>
                <div>
                  <p className="login__brand-feature-title">{feature.title}</p>
                  <p className="login__brand-feature-body">{feature.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Pie */}
      <footer className="login__brand-footer">
        <span>{copy.footerLeft}</span>
        <span className="login__brand-meta">
          © {year} · {copy.footerRight}
        </span>
      </footer>
    </aside>
  );
};

export default BrandPanel;