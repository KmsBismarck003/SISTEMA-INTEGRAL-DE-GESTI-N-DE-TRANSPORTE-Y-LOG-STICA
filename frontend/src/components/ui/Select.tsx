import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  children,
  className = '',
  id,
  style,
  ...props
}) => (
  <div style={{ width: '100%' }}>
    {label && (
      <label
        htmlFor={id}
        style={{
          display: 'block',
          fontSize: '12px',
          fontWeight: '500',
          color: 'var(--text-secondary)',
          marginBottom: '6px',
          letterSpacing: '-0.01em',
        }}
      >
        {label}
      </label>
    )}
    <select
      id={id}
      style={{
        width: '100%',
        height: '34px',
        borderRadius: 'var(--radius-md)',
        border: `1px solid ${error ? 'var(--danger)' : 'var(--border-base)'}`,
        background: 'var(--bg-input)',
        color: 'var(--text-primary)',
        fontSize: '12.5px',
        fontFamily: 'inherit',
        letterSpacing: '-0.01em',
        padding: '0 10px',
        outline: 'none',
        cursor: 'pointer',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        appearance: 'auto',
        ...style,
      }}
      className={`
        hover:border-[var(--border-strong)]
        focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-subtle)]
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      {...props}
    >
      {children}
    </select>
    {error && (
      <p style={{ fontSize: '11.5px', color: 'var(--danger)', marginTop: '4px' }} className="animate-fadeIn">
        {error}
      </p>
    )}
  </div>
);
export default Select;
