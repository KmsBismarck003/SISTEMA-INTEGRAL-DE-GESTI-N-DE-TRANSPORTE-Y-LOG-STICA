/**
 * components/BrandMark/BrandMark.tsx
 * ────────────────────────────────────────────────────────────────────────────
 * Isotipo de SIG-LOG.
 *
 * Representa una "ruta de entrega": dos nodos (origen y destino) unidos por
 * una línea curva. El trazo remite a un recorrido logístico sin recurrir a
 * símbolos trillados (camiones, paquetes, etc.).
 *
 * Propiedades:
 *  - size: lado del cuadrado en píxeles (el SVG es 1:1).
 */
import React from 'react';

interface BrandMarkProps {
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 34 }) => {
  // Identificador único por instancia: permite renderizar el isotipo varias
  // veces (panel de marca + versión móvil) sin conflictos de gradiente.
  const gradientId = React.useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 34 34"
      fill="none"
      role="img"
      aria-label="Isotipo SIG-LOG"
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5f8cff" />
          <stop offset="1" stopColor="#3564f0" />
        </linearGradient>
      </defs>

      {/* Contenedor redondeado del isotipo */}
      <rect x="1" y="1" width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <rect x="1" y="1" width="32" height="32" rx="9" stroke="rgba(255,255,255,0.18)" />

      {/* Ruta: nodo origen → nodo destino */}
      <path
        d="M10.5 23.5 C 15.5 23.5, 16.5 10.5, 23.5 10.5"
        stroke="#ffffff"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="10.5" cy="23.5" r="2.4" fill="#ffffff" />
      <circle cx="23.5" cy="10.5" r="2.4" fill="#ffffff" />
    </svg>
  );
};

export default BrandMark;