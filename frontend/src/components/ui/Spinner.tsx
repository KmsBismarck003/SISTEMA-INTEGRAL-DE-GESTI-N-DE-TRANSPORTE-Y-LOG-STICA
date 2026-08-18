import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizes: Record<string, { width: string; height: string; border: string }> = {
  sm: { width: '14px', height: '14px', border: '1.5px' },
  md: { width: '20px', height: '20px', border: '2px' },
  lg: { width: '28px', height: '28px', border: '2px' },
};

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', className = '' }) => {
  const s = sizes[size];
  return (
    <div
      style={{
        width: s.width,
        height: s.height,
        borderRadius: '99px',
        border: `${s.border} solid var(--border-strong)`,
        borderTopColor: 'var(--accent)',
        animation: 'spin 0.7s linear infinite',
        flexShrink: 0,
      }}
      className={className}
    />
  );
};

export const LoadingBlock: React.FC<SpinnerProps> = ({ size = 'md' }) => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '40px 0' }}>
    <Spinner size={size} />
  </div>
);