/**
 * components/Wordmark/Wordmark.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Logotipo horizontal compuesto: isotipo + texto "SIG-LOG".
 *
 * Variantes:
 *  - tone="light": texto claro. Pensado para superficies oscuras
 *    (panel de marca del Login).
 *  - tone="theme": usa los tokens del tema activo. Pensado para
 *    superficies de la aplicación (cabecera móvil del Login).
 */
import React from 'react';
import BrandMark from '../BrandMark/BrandMark';
import './Wordmark.css';

interface WordmarkProps {
  tone?: 'light' | 'theme';
}

export const Wordmark: React.FC<WordmarkProps> = ({ tone = 'light' }) => (
  <div className={`wm ${tone === 'light' ? 'wm--light' : 'wm--theme'}`}>
    <BrandMark size={30} />
    <span className="wm__name">SIG-LOG</span>
  </div>
);

export default Wordmark;