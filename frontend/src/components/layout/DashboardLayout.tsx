import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

interface DashboardLayoutProps {
  role: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  title: string;
  alertsCount?: number;
  onAlertsClick?: () => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  role,
  activeTab,
  setActiveTab,
  title,
  alertsCount = 0,
  onAlertsClick,
  children,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen relative" style={{ background: 'var(--bg-page)' }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} role={role} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} alertsCount={alertsCount} onAlertsClick={onAlertsClick} />
        <main className="flex-1 overflow-y-auto" style={{ padding: '20px 24px' }}>
          <div style={{ maxWidth: '1280px', width: '100%', margin: '0 auto' }} className="animate-fadeIn">
            {children}
          </div>
        </main>
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          width: '32px',
          height: '32px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-base)',
          color: 'var(--text-muted)',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          zIndex: 40,
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-overlay)';
          (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-surface)';
          (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
        }}
        aria-label="Cambiar tema"
        title={theme === 'light' ? 'Modo Oscuro' : 'Modo Claro'}
      >
        {theme === 'light'
          ? <Moon size={13} strokeWidth={1.75} />
          : <Sun  size={13} strokeWidth={1.75} />
        }
      </button>
    </div>
  );
};
