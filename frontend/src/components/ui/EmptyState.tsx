import React from 'react';

interface EmptyStateProps {
  message: string;
  /** Número de columnas cuando se usa dentro de una tabla. */
  colSpan?: number;
  /**
   * - `table` (default): renderiza `<tr>` — para usar dentro de `<TBody>`.
   * - `block`: renderiza un `<div>` — para contenedores que no son tabla
   *   (p. ej. paneles vacíos en un modal).
   */
  variant?: 'table' | 'block';
  className?: string;
}

const blockClass = 'py-10 text-center text-sm text-[var(--text-muted)]';

export const EmptyState: React.FC<EmptyStateProps> = ({
  message,
  colSpan = 99,
  variant = 'table',
  className = '',
}) =>
  variant === 'block' ? (
    <div className={`${blockClass} ${className}`}>{message}</div>
  ) : (
    <tr className={className}>
      <td colSpan={colSpan} className="text-center text-sm text-[var(--text-muted)] py-10">
        {message}
      </td>
    </tr>
  );

export default EmptyState;