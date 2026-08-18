import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '20px',
    }}
    className={className}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
      {icon && (
        <div
          style={{
            flexShrink: 0,
            color: 'var(--text-muted)',
            lineHeight: 0,
          }}
        >
          {icon}
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <h2
          style={{
            fontSize: '15px',
            fontWeight: '700',
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </h2>
        {description && (
          <p
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginTop: '2px',
              letterSpacing: '-0.01em',
            }}
          >
            {description}
          </p>
        )}
      </div>
    </div>
    {action && (
      <div style={{ flexShrink: 0, marginLeft: '16px' }}>
        {action}
      </div>
    )}
  </div>
);