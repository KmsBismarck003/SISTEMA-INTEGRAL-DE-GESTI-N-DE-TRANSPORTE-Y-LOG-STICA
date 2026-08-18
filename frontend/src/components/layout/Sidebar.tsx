import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Truck,
  UserCheck,
  Package,
  Wrench,
  Fuel,
  Map,
  FileText,
  LogOut,
  Brain,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Factory,
  Activity,
  Calendar
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  role: string;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN:      'Administrador',
  SUPERVISOR: 'Supervisor',
  OPERATOR:   'Operador',
  ANALYST:    'Analista',
};

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, role }) => {
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const getNavItems = () => {
    switch (role) {
      case 'ADMIN':
        return [
          { id: 'resumen',       label: 'Resumen',       icon: <LayoutDashboard size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'usuarios',      label: 'Usuarios',      icon: <Users           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'clientes',      label: 'Clientes',      icon: <Users           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'vehiculos',     label: 'Vehículos',     icon: <Truck           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operadores',    label: 'Operadores',    icon: <UserCheck       size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'rutas',         label: 'Rutas',         icon: <Map             size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'entregas',      label: 'Entregas',      icon: <Package         size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'mantenimiento', label: 'Mantenimiento', icon: <Wrench          size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'combustible',   label: 'Combustible',   icon: <Fuel            size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'plantas',       label: 'Plantas',       icon: <Factory         size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'bitacora',      label: 'Auditoría',     icon: <FileText        size={15} strokeWidth={1.75} className="shrink-0" /> },
        ];
      case 'SUPERVISOR':
        return [
          { id: 'resumen',       label: 'Panel',         icon: <LayoutDashboard size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'vehiculos',     label: 'Vehículos',     icon: <Truck           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operadores',    label: 'Choferes',      icon: <UserCheck       size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'entregas',      label: 'Entregas',      icon: <Package         size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'rutas',         label: 'Rutas',         icon: <Map             size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'clientes',      label: 'Clientes',      icon: <Users           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'mantenimiento', label: 'Mantenimiento', icon: <Wrench          size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'combustible',   label: 'Combustible',   icon: <Fuel            size={15} strokeWidth={1.75} className="shrink-0" /> },
        ];
      case 'OPERATOR':
        return [
          { id: 'mis_entregas', label: 'Mis Entregas', icon: <Package size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'combustible',  label: 'Combustible',  icon: <Fuel    size={15} strokeWidth={1.75} className="shrink-0" /> },
        ];
      case 'ANALYST':
        return [
          { id: 'resumen',             label: 'KPIs',               icon: <LayoutDashboard size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operational_kpis',    label: 'KPIs y Costos',      icon: <Activity        size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operational_routes',  label: 'Rutas e Incidentes', icon: <Map             size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operational_fleet',   label: 'Flota y Choferes',   icon: <Truck           size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'operational_demand',  label: 'Tendencias',         icon: <Calendar        size={15} strokeWidth={1.75} className="shrink-0" /> },
          { id: 'analitica_ml',        label: 'Modelos ML',         icon: <Brain           size={15} strokeWidth={1.75} className="shrink-0" /> },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <aside
      style={{
        width: collapsed ? '52px' : 'var(--sidebar-width)',
        background: 'var(--sidebar-bg)',
        borderRight: '1px solid var(--border-subtle)',
        transition: 'width 0.22s cubic-bezier(0.16,1,0.3,1)',
      }}
      className="flex flex-col shrink-0 min-h-screen overflow-hidden"
    >
      {/* Brand bar */}
      <div
        style={{
          height: 'var(--header-height)',
          borderBottom: '1px solid var(--border-subtle)',
          flexShrink: 0,
        }}
        className="flex items-center justify-between px-3"
      >
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 13 13" fill="none">
                <path d="M2 3h9M2 6.5h5.5M2 10h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
            </div>
            <span
              style={{ letterSpacing: '-0.04em', fontSize: '13.5px', fontWeight: '700' }}
              className="text-[var(--text-primary)] truncate block"
            >
              SIG-LOG
            </span>
          </div>
        )}

        {collapsed && (
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 13 13" fill="none">
              <path d="M2 3h9M2 6.5h5.5M2 10h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
          </div>
        )}

        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            style={{
              width: '24px',
              height: '24px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'color 0.15s ease, background 0.15s ease',
            }}
            className="hover:text-[var(--text-secondary)] hover:bg-[var(--bg-overlay)]"
            aria-label="Colapsar menú"
          >
            <ChevronLeft size={13} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 px-1.5 overflow-y-auto overflow-x-hidden">
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            style={{
              width: '100%',
              height: '32px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              marginBottom: '4px',
              transition: 'color 0.15s ease, background 0.15s ease',
            }}
            className="hover:text-[var(--text-secondary)] hover:bg-[var(--bg-overlay)]"
            title="Expandir"
          >
            <ChevronRight size={13} />
          </button>
        )}

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={collapsed ? item.label : undefined}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: isActive ? 'var(--bg-overlay)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12.5px',
                fontWeight: isActive ? '500' : '400',
                letterSpacing: '-0.01em',
                fontFamily: 'inherit',
                cursor: 'pointer',
                transition: 'all 0.12s ease',
                padding: collapsed ? '8px' : '8px 10px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                marginBottom: '1px',
              }}
              className="hover:bg-[var(--bg-overlay)] hover:text-[var(--text-secondary)]"
            >
              {/* Active indicator */}
              {!collapsed && (
                <span
                  style={{
                    width: '2px',
                    height: isActive ? '14px' : '0px',
                    borderRadius: '99px',
                    background: 'var(--accent)',
                    flexShrink: 0,
                    transition: 'height 0.2s ease',
                  }}
                />
              )}
              <span style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: 0 }}>
                {item.icon}
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User / Logout */}
      <div
        style={{ borderTop: '1px solid var(--border-subtle)', padding: '8px 6px', flexShrink: 0 }}
      >
        {!collapsed && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 10px',
              borderRadius: 'var(--radius-md)',
              marginBottom: '4px',
            }}
          >
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-overlay)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="min-w-0">
              <p
                style={{ fontSize: '12px', fontWeight: '500', letterSpacing: '-0.01em', color: 'var(--text-primary)' }}
                className="truncate"
              >
                {user?.username}
              </p>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }} className="truncate">
                {ROLE_LABELS[role] ?? role}
              </p>
            </div>
          </div>
        )}

        <button
          onClick={logout}
          title="Cerrar Sesión"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: 'transparent',
            fontSize: '12.5px',
            fontFamily: 'inherit',
            fontWeight: '400',
            cursor: 'pointer',
            transition: 'all 0.12s ease',
            padding: collapsed ? '8px' : '8px 10px',
            justifyContent: collapsed ? 'center' : 'flex-start',
            color: 'var(--text-muted)',
          }}
          className="hover:text-[var(--danger)] hover:bg-[var(--danger-subtle)]"
        >
          <LogOut size={14} strokeWidth={1.75} className="shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
