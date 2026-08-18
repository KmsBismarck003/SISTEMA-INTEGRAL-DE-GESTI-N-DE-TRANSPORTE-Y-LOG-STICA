import React, { useState } from 'react';
import { useAnalystStats } from '../../../hooks/useAnalystStats';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import MLAnalyticsTab from './MLAnalyticsTab';
import KPIReportsTab from './KPIReportsTab';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Package, Clock, AlertTriangle, DollarSign, Activity, Map, Truck, Calendar, Brain } from 'lucide-react';

const MODULE_CARDS = [
  {
    tab: 'operational_kpis',
    title: 'KPIs y Costos',
    desc: 'Estructura de costos, combustible, taller y eficiencias.',
    icon: <Activity size={14} strokeWidth={1.75} />,
    color: 'var(--accent)',
    bg:    'var(--accent-subtle)',
  },
  {
    tab: 'operational_routes',
    title: 'Rutas e Incidentes',
    desc: 'Uso de rutas, demoras promedio e incidencias.',
    icon: <Map size={14} strokeWidth={1.75} />,
    color: 'var(--success)',
    bg:    'var(--success-subtle)',
  },
  {
    tab: 'operational_fleet',
    title: 'Flota y Choferes',
    desc: 'Rendimiento de operadores y vehículos de la flota.',
    icon: <Truck size={14} strokeWidth={1.75} />,
    color: 'var(--info)',
    bg:    'var(--info-subtle)',
  },
  {
    tab: 'operational_demand',
    title: 'Tendencias y Demanda',
    desc: 'Historial de entregas, demanda diaria y por hora.',
    icon: <Calendar size={14} strokeWidth={1.75} />,
    color: 'var(--warning)',
    bg:    'var(--warning-subtle)',
  },
  {
    tab: 'analitica_ml',
    title: 'Modelos Predictivos ML',
    desc: 'Modelos avanzados de predicción de demora y mantenimientos.',
    icon: <Brain size={14} strokeWidth={1.75} />,
    color: '#a78bfa',
    bg:    'rgba(167,139,250,0.08)',
  },
];

export const AnalystDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('resumen');
  const { stats, loading } = useAnalystStats();

  const getTabTitle = () => {
    switch (activeTab) {
      case 'resumen':            return 'Resumen Analítico';
      case 'operational_kpis':   return 'KPIs y Costos';
      case 'operational_routes': return 'Rutas e Incidentes';
      case 'operational_fleet':  return 'Flota y Choferes';
      case 'operational_demand': return 'Tendencias y Demanda';
      case 'analitica_ml':       return 'Modelos Predictivos ML';
      default:                   return 'Panel Analista';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'resumen':
        return (
          <div className="flex flex-col gap-5 sm:gap-6 animate-fadeIn">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Resumen Analítico</CardTitle>
                  <CardDescription>Indicadores extraídos de transacciones reales del sistema.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MODULE_CARDS.map(({ tab, title, desc, icon, color, bg }) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      style={{
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--bg-elevated)',
                      }}
                      className="hover:border-[var(--border-base)] hover:bg-[var(--bg-overlay)] transition-all duration-150 cursor-pointer text-left p-3.5 sm:p-4 flex items-start gap-3"
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: 'var(--radius-sm)',
                          background: bg,
                          color: color,
                          flexShrink: 0,
                        }}
                        className="flex items-center justify-center"
                      >
                        {icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">{title}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-relaxed">{desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {loading ? (
              <LoadingBlock size="md" />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <Card>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-md bg-[var(--info-subtle)]">
                        <Package size={12} strokeWidth={1.75} style={{ color: 'var(--info)' }} />
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Despachos Totales
                      </span>
                    </div>
                    <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                      {stats.totalDeliveries}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-2">
                      Concluidos: {stats.completed}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-md bg-[var(--warning-subtle)]">
                        <Clock size={12} strokeWidth={1.75} style={{ color: 'var(--warning)' }} />
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Retrasos e Incidencias
                      </span>
                    </div>
                    <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                      {stats.delayed}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-2 flex items-center gap-1.5">
                      <AlertTriangle size={11} strokeWidth={1.75} style={{ color: 'var(--danger)' }} />
                      Incidencias: {stats.incidents}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-md bg-[var(--success-subtle)]">
                        <DollarSign size={12} strokeWidth={1.75} style={{ color: 'var(--success)' }} />
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Gasto Operativo
                      </span>
                    </div>
                    <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)] font-mono">
                      ${(stats.fuelSpent + stats.maintSpent).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-2">
                      Combustible: ${stats.fuelSpent.toLocaleString('es-MX')} · Taller: ${stats.maintSpent.toLocaleString('es-MX')}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      case 'operational_kpis':   return <KPIReportsTab activeTab="general" />;
      case 'operational_routes': return <KPIReportsTab activeTab="routes" />;
      case 'operational_fleet':  return <KPIReportsTab activeTab="fleet" />;
      case 'operational_demand': return <KPIReportsTab activeTab="demand" />;
      case 'analitica_ml':       return <MLAnalyticsTab />;
      default:                   return <div className="text-[var(--text-muted)]">Sección no encontrada.</div>;
    }
  };

  return (
    <DashboardLayout
      role="ANALYST"
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      title={getTabTitle()}
    >
      {renderContent()}
    </DashboardLayout>
  );
};
export default AnalystDashboard;
