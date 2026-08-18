import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<string, React.CSSProperties> = {
  primary: {
    background: 'var(--accent)',
    color: '#ffffff',
    border: 'none',
  },
  secondary: {
    background: 'var(--bg-overlay)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-base)',
  },
  danger: {
    background: 'var(--danger)',
    color: '#ffffff',
    border: 'none',
  },
  success: {
    background: 'var(--success)',
    color: '#ffffff',
    border: 'none',
  },
  outline: {
    background: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-base)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text-secondary)',
    border: 'none',
  },
};

const sizeStyles: Record<string, React.CSSProperties> = {
  sm: { height: '28px', padding: '0 10px',  fontSize: '11.5px', gap: '5px', borderRadius: 'var(--radius-sm)' },
  md: { height: '32px', padding: '0 12px', fontSize: '12.5px', gap: '6px', borderRadius: 'var(--radius-md)' },
  lg: { height: '36px', padding: '0 14px', fontSize: '13px',   gap: '7px', borderRadius: 'var(--radius-md)' },
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  children,
  className = '',
  disabled,
  style,
  ...props
}) => {
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '500',
    fontFamily: 'inherit',
    letterSpacing: '-0.01em',
    cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    opacity: disabled || isLoading ? 0.5 : 1,
    transition: 'all 0.15s ease',
    userSelect: 'none',
    outline: 'none',
    ...variantStyles[variant],
    ...sizeStyles[size],
    ...style,
  };

  return (
    <button
      disabled={disabled || isLoading}
      style={baseStyle}
      className={`hover:brightness-110 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <div
            style={{
              width: '11px',
              height: '11px',
              borderRadius: '99px',
              border: '1.5px solid currentColor',
              borderTopColor: 'transparent',
              animation: 'spin 0.7s linear infinite',
              flexShrink: 0,
            }}
          />
          <span>Cargando...</span>
        </>
      ) : children}
    </button>
  );
};
