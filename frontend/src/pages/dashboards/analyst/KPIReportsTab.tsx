import React, { useState, useEffect, useRef } from 'react';
import { useOperationalReports } from '../../../hooks/useOperationalReports';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { TabButton } from '../../../components/ui/TabButton';
import { getStoredUser } from '../../../services/auth.service';
import {
  generatePDFReport,
  collectReportSections,
  exportOperationalReportToExcel,
  ExportButton,
  ReportExportModal
} from '../../../lib/matispdf';
import type { ReportSection } from '../../../lib/matispdf';
import {
  Clock, BarChart3, Truck, Fuel,
  AlertTriangle, Calendar, Activity, CheckCircle2,
  Filter, RotateCcw, Lock, Wrench
} from 'lucide-react';
import {
  TripsAnalysis,
  FuelAnalysis,
  MaintenanceAnalysis,
  IncidentsAnalysis,
  OperatorsAnalysis,
  RoutesAnalysis,
  DeliveriesAnalysis,
  ServiceDemandAnalysis
} from '../../../components/charts';

type SubTab = 'general' | 'routes' | 'fleet' | 'demand';

interface KPIReportsTabProps {
  activeTab?: SubTab;
}

export const KPIReportsTab: React.FC<KPIReportsTabProps> = ({ activeTab }) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>(activeTab || 'general');
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportSections, setExportSections] = useState<ReportSection[]>([]);
  const chartsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab) {
      setActiveSubTab(activeTab);
    }
  }, [activeTab]);

  // Retrieve user branch (plant) boundary - only restricted if user is a SUPERVISOR
  const user = getStoredUser();
  const isSupervisor = user?.role === 'SUPERVISOR';
  const branchRestriction = isSupervisor ? user?.branch : undefined;

  const {
    loading,
    error,
    data,
    filters,
    updateFilter,
    clearFilters,
    reload
  } = useOperationalReports(branchRestriction ? { plant: branchRestriction } : {});

  // Automatically enforce plant boundary on filters change / load
  useEffect(() => {
    if (branchRestriction && filters.plant !== branchRestriction) {
      updateFilter('plant', branchRestriction);
    }
  }, [branchRestriction, filters.plant]);

  const tabs: { id: SubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'general', label: 'KPIs y Costos',     icon: <Activity className="h-3.5 w-3.5" /> },
    { id: 'routes',  label: 'Rutas e Incidentes', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'fleet',   label: 'Flota y Choferes',  icon: <Truck className="h-3.5 w-3.5" /> },
    { id: 'demand',  label: 'Tendencias y Demanda', icon: <Calendar className="h-3.5 w-3.5" /> },
  ];

  const activeTabLabel = tabs.find((t) => t.id === activeSubTab)?.label ?? 'KPIs y Costos';

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--danger-subtle)] border border-rose-500/20 text-center max-w-xl mx-auto my-12">
        <AlertTriangle className="h-10 w-10 text-[var(--danger)] mx-auto mb-4 animate-bounce" />
        <h3 className="text-base font-bold text-[var(--text-primary)] mb-2">Error de Conexión Analítica</h3>
        <p className="text-xs text-[var(--text-muted)] mb-5">{error}</p>
        <button
          onClick={reload}
          className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-lg text-xs font-bold transition-all"
        >
          Reintentar Carga
        </button>
      </div>
    );
  }

  // --- Calculations for high-level cards ---
  const totalFuelCost = data?.fuel_cost_by_vehicle?.reduce((sum: number, v: any) => sum + v.cost, 0) || 0;
  const totalMaintCost = data?.maint_cost_by_vehicle?.reduce((sum: number, v: any) => sum + v.cost, 0) || 0;
  const totalCompleted = (data?.delayed_deliveries?.on_time || 0) + (data?.delayed_deliveries?.delayed || 0);
  const onTimeRate = totalCompleted > 0 ? ((data?.delayed_deliveries?.on_time || 0) / totalCompleted) * 100 : null;

  const avgDelay = data?.routes_delays?.length > 0
    ? (data.routes_delays.reduce((sum: number, r: any) => sum + r.avg_delay_min, 0) / data.routes_delays.length)
    : 0;

  const options = data?.filter_options || {};

  const buildFilterSummary = () => {
    const parts: string[] = [];
    if (filters.year) parts.push(`Año: ${filters.year}`);
    if (filters.month) parts.push(`Mes: ${filters.month}`);
    if (filters.plant) parts.push(`Planta: ${filters.plant}`);
    if (filters.vehicle_id) {
      const v = options.vehicles?.find((x: any) => String(x.id) === String(filters.vehicle_id));
      parts.push(`Vehículo: ${v?.name ?? filters.vehicle_id}`);
    }
    if (filters.operator_id) {
      const o = options.operators?.find((x: any) => String(x.id) === String(filters.operator_id));
      parts.push(`Operador: ${o?.name ?? filters.operator_id}`);
    }
    if (filters.route_id) {
      const r = options.routes?.find((x: any) => String(x.id) === String(filters.route_id));
      parts.push(`Ruta: ${r?.name ?? filters.route_id}`);
    }
    if (filters.status) parts.push(`Estado: ${filters.status}`);
    if (filters.incident) parts.push(`Incidencia: ${filters.incident}`);
    return parts.length > 0 ? parts.join('  ·  ') : 'Vista global (sin filtros adicionales)';
  };

  const handleExportPDF = () => {
    setExportSections(collectReportSections(chartsRef.current));
    setExportModalOpen(true);
  };

  const handleGeneratePDF = async (selected: ReportSection[]) => {
    await generatePDFReport({
      title: `Reporte Operativo — ${activeTabLabel}`,
      subtitle: `Filtros aplicados: ${buildFilterSummary()}`,
      filename: `reporte_operativo_${activeSubTab}.pdf`,
      summary: [
        { label: 'Puntualidad Global', value: onTimeRate === null ? '—' : `${onTimeRate.toFixed(1)}%` },
        { label: 'Demora Ponderada', value: `${avgDelay.toFixed(1)} min` },
        { label: 'Gasto Combustible', value: `$${totalFuelCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}` },
        { label: 'Gasto Taller', value: `$${totalMaintCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}` },
      ],
      sections: selected,
    });
    setExportModalOpen(false);
  };

  const handleExportExcel = async () => {
    if (!data) return;
    exportOperationalReportToExcel(data, `reporte_operativo_${activeSubTab}.xlsx`);
  };

  return (
    <div className="space-y-8 sm:space-y-8">
      {/* 1. Header with Collapsible Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-subtle)] shrink-0">
                <Filter className="h-3.5 w-3.5 text-[var(--accent)]" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm">Panel de Filtros Multidimensionales</CardTitle>
                <CardDescription className="text-[11px]">
                  {branchRestriction
                    ? `Limitado a Sucursal: ${branchRestriction}`
                    : 'Filtra y segmenta la inteligencia operativa en tiempo real'}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={clearFilters}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:border-[var(--border-base)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all text-[11px] font-semibold"
                title="Restablecer Filtros"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">Limpiar</span>
              </button>
              <button
                onClick={() => setFiltersOpen(!filtersOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-500/20 bg-[var(--accent-subtle)] text-[var(--accent)] hover:text-[var(--accent-hover)] transition-all text-[11px] font-bold"
              >
                {filtersOpen ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
        </CardHeader>

        {filtersOpen && (
          <CardContent className="pt-3 pb-5 border-t border-[var(--border-subtle)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Year Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Año</label>
                <select
                  value={filters.year || ''}
                  onChange={(e) => updateFilter('year', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Todos</option>
                  {options.years?.map((y: any) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Month Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Mes</label>
                <select
                  value={filters.month || ''}
                  onChange={(e) => updateFilter('month', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Todos</option>
                  {options.months?.map((m: any) => (
                    <option key={m.value} value={m.value}>{m.name}</option>
                  ))}
                </select>
              </div>

              {/* Plant (Branch) Selector */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Planta / Sucursal</label>
                  {branchRestriction && <Lock className="h-2.5 w-2.5 text-[var(--danger)]" />}
                </div>
                <select
                  value={filters.plant || ''}
                  onChange={(e) => updateFilter('plant', e.target.value)}
                  disabled={!!branchRestriction}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-60 transition-all font-mono"
                >
                  <option value="">Todas</option>
                  {options.plants?.map((p: any) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Vehicle Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Vehículo</label>
                <select
                  value={filters.vehicle_id || ''}
                  onChange={(e) => updateFilter('vehicle_id', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Todos</option>
                  {options.vehicles?.map((v: any) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>

              {/* Operator Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Operador</label>
                <select
                  value={filters.operator_id || ''}
                  onChange={(e) => updateFilter('operator_id', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Todos</option>
                  {options.operators?.map((o: any) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>

              {/* Route Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Ruta</label>
                <select
                  value={filters.route_id || ''}
                  onChange={(e) => updateFilter('route_id', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Todas</option>
                  {options.routes?.map((r: any) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              {/* Delivery Status Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Estado Despacho</label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => updateFilter('status', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all font-mono"
                >
                  <option value="">Todos</option>
                  {options.statuses?.map((s: any) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Incident Selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Incidencia</label>
                <select
                  value={filters.incident || ''}
                  onChange={(e) => updateFilter('incident', e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-base)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-all"
                >
                  <option value="">Ambos</option>
                  <option value="SI">Con Incidencia</option>
                  <option value="NO">Sin Incidencia</option>
                </select>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* 1.5 Export Toolbar */}
      {!loading && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--text-primary)] truncate">Reporte de la sección: {activeTabLabel}</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Exporta los gráficos visibles con los filtros aplicados como PDF, o la información completa como Excel.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <ExportButton variant="pdf" label="Exportar PDF" onClick={handleExportPDF} disabled={loading} />
            <ExportButton variant="excel" label="Exportar Excel" onClick={handleExportExcel} disabled={loading || !data} />
          </div>
        </div>
      )}

      {/* 2. Loading State */}
      {loading ? (
        <div className="h-80 sm:h-96 flex flex-col items-center justify-center bg-[var(--bg-surface)] backdrop-blur border border-[var(--border-subtle)] rounded-2xl">
          <LoadingBlock size="lg" />
          <span className="text-xs text-[var(--text-muted)] font-semibold mt-4 tracking-widest uppercase animate-pulse">Agregando transacciones DW...</span>
        </div>
      ) : (
        <div className="space-y-8 sm:space-y-8 animate-fadeIn">
          {/* 3. High-level KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: 'Puntualidad Global',
                value: onTimeRate === null ? '—' : `${onTimeRate.toFixed(1)}%`,
                color: 'text-[var(--success)]',
                sub: 'Entregas a tiempo',
                icon: <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
              },
              {
                label: 'Demora Ponderada',
                value: `${avgDelay.toFixed(1)} min`,
                color: 'text-[var(--warning)]',
                sub: 'Promedio por ruta',
                icon: <Clock className="h-4 w-4 text-[var(--warning)]" />
              },
              {
                label: 'Gasto Combustible',
                value: `$${totalFuelCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`,
                color: 'text-[var(--accent)]',
                sub: 'Cargas aprobadas',
                icon: <Fuel className="h-4 w-4 text-[var(--accent)]" />
              },
              {
                label: 'Gasto Taller',
                value: `$${totalMaintCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`,
                color: 'text-[var(--danger)]',
                sub: 'Mantenimiento completado',
                icon: <Wrench className="h-4 w-4 text-[var(--danger)]" />
              },
            ].map(({ label, value, color, sub, icon }) => (
              <Card key={label}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">{label}</p>
                      <p className={`text-lg sm:text-xl font-extrabold mt-2 ${color} font-mono tracking-tight`}>{value}</p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1.5">{sub}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0">
                      {icon}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 4. Sub-Tab Selection Buttons */}
          {!activeTab && (
            <div className="flex gap-1 border-b border-[var(--border-subtle)] pb-3 overflow-x-auto">
              {tabs.map((t) => (
                <TabButton key={t.id} active={activeSubTab === t.id} onClick={() => setActiveSubTab(t.id)}>
                  <span className="flex items-center gap-1.5 font-semibold text-xs whitespace-nowrap">{t.icon}{t.label}</span>
                </TabButton>
              ))}
            </div>
          )}

          {/* 5. Render active Tab Content */}
          <div className="space-y-8 sm:space-y-8" ref={chartsRef}>
            {activeSubTab === 'general' && (
              <div className="space-y-8 sm:space-y-8">
                {/* Cost Analysis Charts */}
                <FuelAnalysis
                  fuelSpentByMonth={data.fuel_spent_by_month}
                  consumptionByVehicle={data.consumption_by_vehicle}
                  fuelCostByVehicle={data.fuel_cost_by_vehicle}
                  fuelEfficiency={data.fuel_efficiency}
                  abnormalConsumption={data.abnormal_consumption}
                />
                <MaintenanceAnalysis
                  failuresByVehicle={data.failures_by_vehicle}
                  failureCauses={data.failure_causes}
                  maintenanceByVehicle={data.maintenance_by_vehicle}
                  maintCostByVehicle={data.maint_cost_by_vehicle}
                  operativeCostByVehicle={data.operative_cost_by_vehicle}
                />
              </div>
            )}

            {activeSubTab === 'routes' && (
              <div className="space-y-8 sm:space-y-8">
                <RoutesAnalysis
                  routesTrips={data.routes_trips}
                  routesDelays={data.routes_delays}
                  routesDuration={data.routes_duration}
                />
                <IncidentsAnalysis
                  incidentsFrequent={data.incidents_frequent}
                  incidentsByMonth={data.incidents_by_month}
                  incidentsByVehicle={data.incidents_by_vehicle}
                  incidentsByRoute={data.incidents_by_route}
                />
              </div>
            )}

            {activeSubTab === 'fleet' && (
              <div className="space-y-8 sm:space-y-8">
                <OperatorsAnalysis
                  operatorsTrips={data.operators_trips}
                  operatorsDeliveries={data.operators_deliveries}
                />
              </div>
            )}

            {activeSubTab === 'demand' && (
              <div className="space-y-8 sm:space-y-8">
                <TripsAnalysis
                  tripsByMonth={data.trips_by_month}
                  tripsByPlant={data.trips_by_plant}
                  tripsByDayOfWeek={data.trips_by_day_of_week}
                  tripsByHour={data.trips_by_hour}
                />
                <DeliveriesAnalysis
                  deliveriesByMonth={data.deliveries_by_month}
                  completedVsIncidents={data.completed_vs_incidents}
                  delayedDeliveries={data.delayed_deliveries}
                />
                <ServiceDemandAnalysis
                  serviceTypeDemand={data.service_type_demand || []}
                  delayCausesRanking={data.delay_causes_ranking || []}
                  fuelCostByRoute={data.fuel_cost_by_route || []}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de selección de diagramas antes de generar el PDF */}
      <ReportExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={`Reporte Operativo — ${activeTabLabel}`}
        subtitle={`Filtros aplicados: ${buildFilterSummary()}`}
        summary={[
          { label: 'Puntualidad Global', value: onTimeRate === null ? '—' : `${onTimeRate.toFixed(1)}%` },
          { label: 'Demora Ponderada', value: `${avgDelay.toFixed(1)} min` },
          { label: 'Gasto Combustible', value: `$${totalFuelCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}` },
          { label: 'Gasto Taller', value: `$${totalMaintCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}` },
        ]}
        sections={exportSections}
        author={user ? { name: user.fullName || user.username, role: user.role } : null}
        onConfirm={handleGeneratePDF}
      />
    </div>
  );
};

export default KPIReportsTab;
