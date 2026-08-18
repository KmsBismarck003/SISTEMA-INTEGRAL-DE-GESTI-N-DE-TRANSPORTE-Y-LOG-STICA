import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  title: string;
  alertsCount?: number;
  onAlertsClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, alertsCount = 0, onAlertsClick }) => {
  const { user } = useAuth();

  return (
    <header
      style={{
        height: 'var(--header-height)',
        borderBottom: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        flexShrink: 0,
      }}
      className="px-6 flex items-center justify-between"
    >
      <h1
        style={{
          fontSize: '14px',
          fontWeight: '600',
          letterSpacing: '-0.02em',
          color: 'var(--text-primary)',
        }}
        className="truncate"
      >
        {title}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {alertsCount > 0 && (
          <button
            onClick={onAlertsClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              height: '28px',
              padding: '0 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid rgba(245,158,11,0.15)',
              background: 'var(--warning-subtle)',
              color: 'var(--warning)',
              fontSize: '11.5px',
              fontWeight: '500',
              fontFamily: 'inherit',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease, background 0.15s ease',
            }}
            className="hover:border-amber-500/30"
          >
            <AlertCircle size={12} strokeWidth={2} className="shrink-0" />
            <span>{alertsCount} alerta{alertsCount !== 1 ? 's' : ''}</span>
          </button>
        )}

        {/* User chip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            height: '28px',
            padding: '0 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {/* Online dot */}
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '99px',
              background: 'var(--success)',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: '500',
              color: 'var(--text-secondary)',
              letterSpacing: '-0.01em',
            }}
          >
            {user?.username}
          </span>
        </div>
      </div>
    </header>
  );
};
export default Header;
