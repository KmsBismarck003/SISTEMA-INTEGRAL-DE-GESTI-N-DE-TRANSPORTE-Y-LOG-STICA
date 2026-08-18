import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X, Inbox } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Select } from '../../ui/Select';
import { Pagination } from '../../ui/Pagination';
import type { AlertItem } from '../../../types';

interface AlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AlertItem[];
  actionLabel: string;
  onAction: (actionTab: string) => void;
}

const TAB_LABELS: Record<string, string> = {
  mantenimiento: 'Mantenimiento',
  vehiculos: 'Vehículos',
  operadores: 'Operadores',
  entregas: 'Entregas',
  clientes: 'Clientes',
  rutas: 'Rutas',
  combustible: 'Combustible',
  usuarios: 'Usuarios',
};

type TypeFilter = 'all' | 'error' | 'warning' | 'info';

const TYPE_TABS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'error', label: 'Críticas' },
  { value: 'warning', label: 'Advertencias' },
  { value: 'info', label: 'Información' },
];

export const AlertsDrawer: React.FC<AlertsDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  actionLabel,
  onAction,
}) => {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Escape to close + scroll lock
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  // Reset pagination on filter or data changes
  useEffect(() => {
    setCurrentPage(1);
  }, [typeFilter, categoryFilter, alerts]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    alerts.forEach((a) => {
      if (!map.has(a.actionTab)) {
        map.set(a.actionTab, TAB_LABELS[a.actionTab] ?? a.actionTab);
      }
    });
    return Array.from(map.entries());
  }, [alerts]);

  const filteredAlerts = alerts.filter((a) => {
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    if (categoryFilter !== 'all' && a.actionTab !== categoryFilter) return false;
    return true;
  });

  const paginatedAlerts = filteredAlerts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return createPortal(
    <div
      className={`fixed inset-0 z-50 ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        className={`absolute top-0 right-0 h-full w-full sm:max-w-md bg-[var(--bg-surface)] border-l border-[var(--border-base)] shadow-[var(--shadow-lg)] flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alerts-drawer-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
            <h3 id="alerts-drawer-title" className="text-sm font-semibold text-[var(--text-primary)]">
              Centro de Alertas
            </h3>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">({alerts.length})</span>
          </div>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1 rounded hover:bg-[var(--bg-overlay)] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] shrink-0 space-y-2.5">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              padding: '3px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setTypeFilter(tab.value)}
                style={{
                  flex: 1,
                  fontSize: '11.5px',
                  fontWeight: typeFilter === tab.value ? '500' : '400',
                  fontFamily: 'inherit',
                  padding: '5px 8px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: typeFilter === tab.value ? 'var(--bg-overlay)' : 'transparent',
                  color: typeFilter === tab.value ? 'var(--text-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
                className="hover:text-[var(--text-secondary)]"
              >
                {tab.label}
              </button>
            ))}
          </div>

          {categories.length > 0 && (
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">Todas las categorías</option>
              {categories.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-1.5">
          {paginatedAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-2 text-[var(--text-muted)]">
              <Inbox className="h-7 w-7" />
              <p className="text-xs">Sin alertas para el filtro seleccionado.</p>
            </div>
          ) : (
            paginatedAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-center justify-between gap-3 py-2.5 px-3 rounded-md border text-xs ${
                  alert.type === 'error'
                    ? 'bg-[var(--danger-subtle)] border-rose-500/15 text-[var(--danger)]'
                    : alert.type === 'warning'
                    ? 'bg-[var(--warning-subtle)] border-amber-500/15 text-[var(--warning)]'
                    : 'bg-[var(--accent-subtle)] border-indigo-500/15 text-[var(--accent)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      alert.type === 'error'
                        ? 'bg-[var(--danger)]'
                        : alert.type === 'warning'
                        ? 'bg-[var(--warning)]'
                        : 'bg-[var(--accent)]'
                    }`}
                  />
                  <span className="text-[var(--text-secondary)] leading-relaxed break-words">{alert.message}</span>
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => onAction(alert.actionTab)}
                >
                  {actionLabel}
                </Button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--border-subtle)]">
          <Pagination
            currentPage={currentPage}
            totalItems={filteredAlerts.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>
      </aside>
    </div>,
    document.body
  );
};
export default AlertsDrawer;