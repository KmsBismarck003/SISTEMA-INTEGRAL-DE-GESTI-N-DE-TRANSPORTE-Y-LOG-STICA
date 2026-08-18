import React from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'success' | 'warning' | 'error' | 'info';
  children: React.ReactNode;
}

const variantStyles: Record<string, React.CSSProperties> = {
  success: { background: 'var(--success-subtle)' },
  warning: { background: 'var(--warning-subtle)' },
  error:   { background: 'var(--danger-subtle)' },
  info:    { background: 'var(--info-subtle)' },
};

const borderClasses: Record<string, string> = {
  success: 'border-emerald-500/15',
  warning: 'border-amber-500/15',
  error: 'border-rose-500/15',
  info: 'border-sky-500/15',
};

// El icono conserva el color semántico; el texto del cuerpo usa un color de
// contraste AA en ambos temas (los colores semánticos claros fallan en light).
const iconColors: Record<string, string> = {
  success: 'var(--success)',
  warning: 'var(--warning)',
  error:   'var(--danger)',
  info:    'var(--info)',
};

const icons: Record<string, React.ReactNode> = {
  success: <CheckCircle2 size={13} strokeWidth={2} className="shrink-0" />,
  warning: <AlertTriangle size={13} strokeWidth={2} className="shrink-0" />,
  error:   <ShieldAlert   size={13} strokeWidth={2} className="shrink-0" />,
  info:    <Info          size={13} strokeWidth={2} className="shrink-0" />,
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  children,
  className = '',
  style,
  ...props
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '8px',
      borderRadius: 'var(--radius-md)',
      padding: '10px 12px',
      fontSize: '12px',
      fontWeight: '400',
      lineHeight: '1.5',
      color: 'var(--text-secondary)',
      border: '1px solid',
      ...variantStyles[variant],
      ...style,
    }}
    className={`border ${borderClasses[variant]} ${className}`}
    {...props}
  >
    <span style={{ color: iconColors[variant], display: 'flex', flexShrink: 0 }}>{icons[variant]}</span>
    <div style={{ flex: 1 }}>{children}</div>
  </div>
);
export default Alert;
