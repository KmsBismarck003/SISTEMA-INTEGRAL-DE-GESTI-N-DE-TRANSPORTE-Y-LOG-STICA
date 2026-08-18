import React from 'react';
import { Card, CardContent } from '../../ui/Card';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  footer?: React.ReactNode;
}

const variantIcon: Record<string, { color: string; bg: string; borderClass: string }> = {
  default: {
    color: 'var(--text-muted)',
    bg:    'var(--bg-overlay)',
    borderClass: 'border-[var(--border-base)]',
  },
  success: {
    color: 'var(--success)',
    bg:    'var(--success-subtle)',
    borderClass: 'border-emerald-500/15',
  },
  warning: {
    color: 'var(--warning)',
    bg:    'var(--warning-subtle)',
    borderClass: 'border-amber-500/15',
  },
  danger: {
    color: 'var(--danger)',
    bg:    'var(--danger-subtle)',
    borderClass: 'border-rose-500/15',
  },
  info: {
    color: 'var(--info)',
    bg:    'var(--info-subtle)',
    borderClass: 'border-sky-500/15',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  icon,
  variant = 'default',
  footer,
}) => {
  const iv = variantIcon[variant];
  return (
    <Card>
      <CardContent style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontSize: '10.5px',
                fontWeight: '600',
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
              }}
            >
              {label}
            </p>
            <p
              style={{
                fontSize: '22px',
                fontWeight: '700',
                letterSpacing: '-0.04em',
                color: 'var(--text-primary)',
                marginTop: '4px',
                lineHeight: '1',
              }}
            >
              {value}
            </p>
            {footer && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0 12px',
                  marginTop: '8px',
                  fontSize: '11.5px',
                  color: 'var(--text-muted)',
                }}
              >
                {footer}
              </div>
            )}
          </div>
          <div
            className={`flex items-center justify-center shrink-0 border ${iv.borderClass}`}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: 'var(--radius-md)',
              background: iv.bg,
              color: iv.color,
            }}
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
