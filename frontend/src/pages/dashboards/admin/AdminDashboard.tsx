import React, { useState } from 'react';
import { useDashboardStats } from '../../../hooks/useDashboardStats';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../../components/ui/Card';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Button } from '../../../components/ui/Button';
import { KpiCard } from '../../../components/dashboard/common/KpiCard';
import { AlertsDrawer } from '../../../components/dashboard/common/AlertsDrawer';
import UsersTab from './UsersTab';
import AuditLogsTab from './AuditLogsTab';
import VehiclesManager from '../../../components/dashboard/VehiclesManager';
import OperatorsManager from '../../../components/dashboard/OperatorsManager';
import DeliveriesManager from '../../../components/dashboard/DeliveriesManager';
import FuelManager from '../../../components/dashboard/FuelManager';
import MaintenanceManager from '../../../components/dashboard/MaintenanceManager';
import RoutesManager from '../../../components/dashboard/RoutesManager';
import ClientsManager from '../../../components/dashboard/ClientsManager';
import PlantsManager from '../../../components/dashboard/PlantsManager';
import { Truck, Package, AlertTriangle, DollarSign } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('resumen');
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  const { stats, loading } = useDashboardStats('ADMIN');

  const getTabTitle = () => {
    switch (activeTab) {
      case 'resumen':       return 'Resumen Operacional';
      case 'usuarios':      return 'Control de Usuarios';
      case 'clientes':      return 'Directorio de Clientes';
      case 'vehiculos':     return 'Flota de Vehículos';
      case 'operadores':    return 'Control de Personal';
      case 'rutas':         return 'Administración de Rutas';
      case 'entregas':      return 'Seguimiento de Entregas';
      case 'mantenimiento': return 'Servicios de Taller';
      case 'combustible':   return 'Control de Combustible';
      case 'bitacora':      return 'Registro de Auditoría';
      case 'plantas':       return 'Plantas Logísticas';
      default:              return 'Panel Administrativo';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'resumen':
        if (loading) return <LoadingBlock size="md" />;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} className="animate-fadeIn">
            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <KpiCard
                label="Entregas Totales"
                value={stats.totalDeliveries}
                icon={<Package size={15} strokeWidth={1.75} />}
                variant="info"
                footer={
                  <>
                    <span>
                      Pendientes:{' '}
                      <strong style={{ color: 'var(--warning)', fontWeight: 600 }}>
                        {stats.pendingDeliveries}
                      </strong>
                    </span>
                    <span>
                      En ruta:{' '}
                      <strong style={{ color: 'var(--info)', fontWeight: 600 }}>
                        {stats.activeDeliveries}
                      </strong>
                    </span>
                    <span>
                      Concluidos:{' '}
                      <strong style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {stats.completedDeliveries}
                      </strong>
                    </span>
                  </>
                }
              />

              <KpiCard
                label="Vehículos de Flota"
                value={stats.totalVehicles}
                icon={<Truck size={15} strokeWidth={1.75} />}
                variant="default"
                footer={
                  <>
                    <span>
                      Libres:{' '}
                      <strong style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {stats.availableVehicles}
                      </strong>
                    </span>
                    <span>
                      Taller:{' '}
                      <strong style={{ color: 'var(--danger)', fontWeight: 600 }}>
                        {stats.maintenanceVehicles}
                      </strong>
                    </span>
                  </>
                }
              />

              <KpiCard
                label="Despachos Retrasados"
                value={stats.delayedDeliveries}
                icon={<AlertTriangle size={15} strokeWidth={1.75} />}
                variant={stats.delayedDeliveries > 0 ? 'danger' : 'success'}
                footer={
                  <>
                    <span>
                      Puntualidad:{' '}
                      <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {stats.totalDeliveries > 0
                          ? `${Math.round(((stats.totalDeliveries - stats.delayedDeliveries) / stats.totalDeliveries) * 100)}%`
                          : '—'}
                      </strong>
                    </span>
                    <span>
                      Incidencias:{' '}
                      <strong style={{ color: 'var(--danger)', fontWeight: 600 }}>
                        {stats.incidentsCount}
                      </strong>
                    </span>
                  </>
                }
              />

              <KpiCard
                label="Gasto Operativo Total"
                value={`$${stats.totalSpent.toLocaleString('es-MX', { minimumFractionDigits: 0 })}`}
                icon={<DollarSign size={15} strokeWidth={1.75} />}
                variant="success"
                footer={
                  <>
                    <span>
                      Gas:{' '}
                      <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        ${stats.fuelSpent.toLocaleString('es-MX')}
                      </strong>
                    </span>
                    <span>
                      Taller:{' '}
                      <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        ${stats.maintenanceSpent.toLocaleString('es-MX')}
                      </strong>
                    </span>
                  </>
                }
              />
            </div>

            {/* Alerts banner */}
            {stats.alerts.length > 0 && (
              <Card>
                <CardContent style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '14px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--warning-subtle)',
                        border: '1px solid rgba(245,158,11,0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <AlertTriangle size={14} strokeWidth={1.75} style={{ color: 'var(--warning)' }} />
                    </div>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>
                        Centro de Alertas
                      </p>
                      <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
                        {stats.alerts.length} alerta(s) activa(s) que requieren atención.
                      </p>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" className="shrink-0" onClick={() => setIsAlertsOpen(true)}>
                    Ver alertas
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick actions */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Consola de Administración</CardTitle>
                  <CardDescription>Selecciona una sección para gestionar el sistema logístico.</CardDescription>
                </div>
              </CardHeader>
              <CardContent style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }} className="md:grid-cols-6">
                {[
                  { tab: 'usuarios',      title: 'Cuentas',       desc: 'Usuarios del sistema' },
                  { tab: 'clientes',      title: 'Clientes',      desc: 'Directorio de destinatarios' },
                  { tab: 'vehiculos',     title: 'Flota',         desc: 'Vehículos y estado' },
                  { tab: 'rutas',         title: 'Rutas',         desc: 'Orígenes y destinos' },
                  { tab: 'mantenimiento', title: 'Mantenimiento', desc: 'Alertas de taller' },
                  { tab: 'plantas',       title: 'Plantas',       desc: 'Centros logísticos' },
                ].map(({ tab, title, desc }) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-elevated)',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      transition: 'border-color 0.12s ease, background 0.12s ease',
                    }}
                    className="hover:border-[var(--border-base)] hover:bg-[var(--bg-overlay)]"
                  >
                    <p style={{ fontSize: '12.5px', fontWeight: '600', color: 'var(--text-primary)' }}>{title}</p>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{desc}</p>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        );
      case 'usuarios':      return <UsersTab />;
      case 'clientes':      return <ClientsManager />;
      case 'vehiculos':     return <VehiclesManager />;
      case 'operadores':    return <OperatorsManager />;
      case 'rutas':         return <RoutesManager />;
      case 'entregas':      return <DeliveriesManager />;
      case 'mantenimiento': return <MaintenanceManager />;
      case 'combustible':   return <FuelManager />;
      case 'bitacora':      return <AuditLogsTab />;
      case 'plantas':       return <PlantsManager />;
      default:              return <div>Sección no encontrada.</div>;
    }
  };

  return (
    <DashboardLayout
      role="ADMIN"
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      title={getTabTitle()}
      alertsCount={stats.alerts.length}
      onAlertsClick={() => setIsAlertsOpen(true)}
    >
      {renderContent()}

      <AlertsDrawer
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        alerts={stats.alerts}
        actionLabel="Atender"
        onAction={(tab) => {
          setIsAlertsOpen(false);
          setActiveTab(tab);
        }}
      />
    </DashboardLayout>
  );
};
export default AdminDashboard;