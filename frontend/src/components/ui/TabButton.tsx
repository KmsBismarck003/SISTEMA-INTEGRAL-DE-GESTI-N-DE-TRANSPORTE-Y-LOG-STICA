import React from 'react';

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}

export const TabButton: React.FC<TabButtonProps> = ({ active, onClick, children, className = '' }) => (
  <button
    onClick={onClick}
    style={{
      height: '28px',
      padding: '0 10px',
      fontSize: '12px',
      fontWeight: active ? '500' : '400',
      fontFamily: 'inherit',
      borderRadius: 'var(--radius-sm)',
      border: active ? 'none' : 'none',
      background: active ? 'var(--bg-overlay)' : 'transparent',
      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
      cursor: 'pointer',
      letterSpacing: '-0.01em',
      transition: 'all 0.12s ease',
      userSelect: 'none',
    }}
    className={`hover:text-[var(--text-primary)] hover:bg-[var(--bg-overlay)] ${className}`}
  >
    {children}
  </button>
);