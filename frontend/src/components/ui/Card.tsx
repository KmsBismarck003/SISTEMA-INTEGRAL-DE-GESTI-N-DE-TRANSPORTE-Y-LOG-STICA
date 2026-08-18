import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const cardBase: React.CSSProperties = {
  borderRadius: 'var(--radius-lg)',
  border: '1px solid var(--border-subtle)',
  background: 'var(--bg-surface)',
  boxShadow: 'var(--shadow-sm)',
  overflow: 'hidden',
};

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <div
    style={{ ...cardBase, ...style }}
    className={className}
    {...props}
  >
    {children}
  </div>
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '16px 20px',
      borderBottom: '1px solid var(--border-subtle)',
      ...style,
    }}
    className={className}
    {...props}
  >
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <h3
    style={{
      fontSize: '14px',
      fontWeight: '600',
      letterSpacing: '-0.02em',
      color: 'var(--text-primary)',
      lineHeight: '1.3',
      ...style,
    }}
    className={className}
    {...props}
  >
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <p
    style={{
      fontSize: '12px',
      color: 'var(--text-muted)',
      marginTop: '2px',
      letterSpacing: '-0.01em',
      lineHeight: '1.4',
      ...style,
    }}
    className={className}
    {...props}
  >
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  style,
  ...props
}) => (
  <div
    style={{ padding: '16px 20px', ...style }}
    className={className}
    {...props}
  >
    {children}
  </div>
);
