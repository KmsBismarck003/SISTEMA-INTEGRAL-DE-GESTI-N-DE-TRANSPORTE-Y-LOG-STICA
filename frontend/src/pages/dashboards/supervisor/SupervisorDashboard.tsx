import React, { useState } from 'react';
import { useDashboardStats } from '../../../hooks/useDashboardStats';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../../components/ui/Card';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Button } from '../../../components/ui/Button';
import { KpiCard } from '../../../components/dashboard/common/KpiCard';
import { AlertsDrawer } from '../../../components/dashboard/common/AlertsDrawer';
import VehiclesManager from '../../../components/dashboard/VehiclesManager';
import OperatorsManager from '../../../components/dashboard/OperatorsManager';
import DeliveriesManager from '../../../components/dashboard/DeliveriesManager';
import RoutesManager from '../../../components/dashboard/RoutesManager';
import ClientsManager from '../../../components/dashboard/ClientsManager';
import FuelManager from '../../../components/dashboard/FuelManager';
import MaintenanceManager from '../../../components/dashboard/MaintenanceManager';
import { Truck, Package, AlertTriangle, UserCheck } from 'lucide-react';
import { DeliveryStatusChart } from '../../../components/charts';
import { useAuth } from '../../../context/AuthContext';

export const SupervisorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('resumen');
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const { stats, loading, deliveries } = useDashboardStats('SUPERVISOR');

  const getTabTitle = () => {
    switch (activeTab) {
      case 'resumen':       return 'Panel de Control';
      case 'vehiculos':     return 'Vehículos';
      case 'operadores':    return 'Choferes';
      case 'entregas':      return 'Entregas';
      case 'rutas':         return 'Rutas';
      case 'clientes':      return 'Clientes';
      case 'mantenimiento': return 'Mantenimiento';
      case 'combustible':   return 'Combustible';
      default:              return 'Panel Supervisor';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'resumen':
        if (loading) return <LoadingBlock size="md" />;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} className="animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <KpiCard
                label="Entregas Activas"
                value={stats.activeDeliveries}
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
                      Concluidos:{' '}
                      <strong style={{ color: 'var(--success)', fontWeight: 600 }}>
                        {stats.completedDeliveries}
                      </strong>
                    </span>
                  </>
                }
              />
              <KpiCard
                label="Flota Disponible"
                value={stats.availableVehicles}
                icon={<Truck size={15} strokeWidth={1.75} />}
                variant="default"
                footer={
                  <>
                    <span>
                      Total:{' '}
                      <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {stats.totalVehicles}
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
                label="Choferes en Ruta"
                value={stats.activeOperators}
                icon={<UserCheck size={15} strokeWidth={1.75} />}
                variant="success"
                footer={
                  <span>
                    Registrados:{' '}
                    <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {stats.totalOperators}
                    </strong>
                  </span>
                }
              />
              <KpiCard
                label="Alertas de Taller"
                value={stats.criticalMaintenances}
                icon={<AlertTriangle size={15} strokeWidth={1.75} />}
                variant={stats.criticalMaintenances > 0 ? 'danger' : 'warning'}
                footer={
                  <span>
                    Programados:{' '}
                    <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {stats.criticalMaintenances}
                    </strong>
                  </span>
                }
              />
            </div>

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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-1">
                <CardHeader>
                  <div>
                    <CardTitle>Estado de Entregas</CardTitle>
                    <CardDescription>Distribución de despachos actuales.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 18px' }}>
                  <DeliveryStatusChart deliveries={deliveries} />
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <div>
                    <CardTitle>Operaciones Logísticas</CardTitle>
                    <CardDescription>Sucursal: {user?.branch || 'Hub Central'}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      { tab: 'entregas',    title: 'Planificar Entregas',   desc: 'Crear asignaciones y despachar' },
                      { tab: 'rutas',       title: 'Definir Trayectos',     desc: 'Editar y crear rutas terrestres' },
                      { tab: 'clientes',    title: 'Clientes',              desc: 'Registrar destinatarios' },
                      { tab: 'combustible', title: 'Combustible',           desc: 'Rendimiento km/L de flota' },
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
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );
      case 'vehiculos':     return <VehiclesManager />;
      case 'operadores':    return <OperatorsManager />;
      case 'entregas':      return <DeliveriesManager />;
      case 'rutas':         return <RoutesManager />;
      case 'clientes':      return <ClientsManager />;
      case 'mantenimiento': return <MaintenanceManager />;
      case 'combustible':   return <FuelManager />;
      default:              return <div style={{ color: 'var(--text-muted)' }}>Sección no encontrada.</div>;
    }
  };

  return (
    <DashboardLayout
      role="SUPERVISOR"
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
        actionLabel="Resolver"
        onAction={(tab) => {
          setIsAlertsOpen(false);
          setActiveTab(tab);
        }}
      />
    </DashboardLayout>
  );
};
export default SupervisorDashboard;