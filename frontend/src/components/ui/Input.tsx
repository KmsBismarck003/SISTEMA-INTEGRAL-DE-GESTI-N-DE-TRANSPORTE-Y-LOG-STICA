import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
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
    <div style={{ position: 'relative' }}>
      {icon && (
        <span
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: '10px',
            display: 'flex',
            alignItems: 'center',
            color: 'var(--text-muted)',
            pointerEvents: 'none',
          }}
        >
          {icon}
        </span>
      )}
      <input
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
          paddingLeft: icon ? '32px' : '10px',
          paddingRight: '10px',
          outline: 'none',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          ...style,
        }}
        className={`
          placeholder:text-[var(--text-muted)]
          hover:border-[var(--border-strong)]
          focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-subtle)]
          disabled:opacity-50 disabled:cursor-not-allowed
          ${className}
        `}
        {...props}
      />
    </div>
    {error && (
      <p
        style={{ fontSize: '11.5px', color: 'var(--danger)', marginTop: '4px' }}
        className="animate-fadeIn"
      >
        {error}
      </p>
    )}
  </div>
);
export default Input;
