import React from 'react';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div style={{ overflowX: 'auto', width: '100%' }}>
    <table
      style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '12.5px' }}
      className={className}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const THead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <thead
    style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}
    className={className}
    {...props}
  >
    {children}
  </thead>
);

export const TBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <tbody className={className} {...props}>
    {children}
  </tbody>
);

export const TR: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <tr
    style={{
      borderBottom: '1px solid var(--border-subtle)',
      transition: 'background 0.12s ease',
      ...style,
    }}
    className={`hover:bg-[var(--bg-elevated)] ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export const TH: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <th
    style={{
      padding: '10px 16px',
      fontSize: '10.5px',
      fontWeight: '600',
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      whiteSpace: 'nowrap',
      lineHeight: '1.4',
      ...style,
    }}
    className={className}
    {...props}
  >
    {children}
  </th>
);

export const TD: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <td
    style={{
      padding: '11px 16px',
      fontSize: '12.5px',
      color: 'var(--text-secondary)',
      letterSpacing: '-0.01em',
      lineHeight: '1.5',
      ...style,
    }}
    className={className}
    {...props}
  >
    {children}
  </td>
);
