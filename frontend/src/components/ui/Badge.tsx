import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  children: React.ReactNode;
}

const variantStyles: Record<string, React.CSSProperties> = {
  success: {
    background: 'var(--success-subtle)',
    color: 'var(--success)',
  },
  warning: {
    background: 'var(--warning-subtle)',
    color: 'var(--warning)',
  },
  danger: {
    background: 'var(--danger-subtle)',
    color: 'var(--danger)',
  },
  info: {
    background: 'var(--info-subtle)',
    color: 'var(--info)',
  },
  default: {
    background: 'var(--bg-overlay)',
    color: 'var(--text-secondary)',
  },
};

const borderClasses: Record<string, string> = {
  success: 'border-emerald-500/15',
  warning: 'border-amber-500/15',
  danger: 'border-rose-500/15',
  info: 'border-sky-500/15',
  default: 'border-[var(--border-base)]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  children,
  className = '',
  style,
  ...props
}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      borderRadius: '4px',
      padding: '2px 6px',
      fontSize: '11px',
      fontWeight: '500',
      letterSpacing: '-0.005em',
      fontFamily: 'inherit',
      border: '1px solid',
      ...variantStyles[variant],
      ...style,
    }}
    className={`border ${borderClasses[variant]} ${className}`}
    {...props}
  >
    {children}
  </span>
);
export default Badge;
