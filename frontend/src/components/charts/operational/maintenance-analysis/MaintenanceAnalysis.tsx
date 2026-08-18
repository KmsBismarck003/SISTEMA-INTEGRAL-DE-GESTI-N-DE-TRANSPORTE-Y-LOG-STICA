import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor } from '../../ChartStyles';
import { Wrench, ShieldAlert, Award, Calculator, Info, DollarSign } from 'lucide-react';

const topN = (arr: any[], key: string | ((e: any) => number), n: number) =>
  [...arr].sort((a, b) =>
    (typeof key === 'function' ? key(b) : (b[key] ?? 0)) - (typeof key === 'function' ? key(a) : (a[key] ?? 0))
  ).slice(0, n);

const fmtK = (v: number, p = '') => v >= 1000 ? `${p}${(v / 1000).toFixed(0)}k` : `${p}${v}`;

const BarTopLabel = ({ x, y, width, value, fmt }: any) => {
  if (value == null) return null;
  return (
    <text x={(x ?? 0) + (width ?? 0) / 2} y={(y ?? 0) - 6}
      textAnchor="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {fmt ? fmt(value) : value}
    </text>
  );
};

const tip = {
  contentStyle: { backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-base)', borderRadius: '10px', padding: '10px 14px', fontSize: '11px' },
  labelStyle: { color: 'var(--text-primary)', fontWeight: 700 },
  cursor: { fill: 'rgba(255,255,255,0.03)' },
};

interface MaintenanceAnalysisProps {
  failuresByVehicle: any[];
  failureCauses: any[];
  maintenanceByVehicle: any[];
  maintCostByVehicle: any[];
  operativeCostByVehicle: any[];
}

export const MaintenanceAnalysis: React.FC<MaintenanceAnalysisProps> = ({
  failuresByVehicle, failureCauses, maintenanceByVehicle, maintCostByVehicle, operativeCostByVehicle,
}) => {
  const empty = (msg: string) => (
    <div className="h-64 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <Wrench className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const topFailures = topN(failuresByVehicle, 'failures', 12);
  const maxF = topFailures[0]?.failures ?? 0;
  const minF = topFailures.length ? Math.min(...topFailures.map(e => e.failures)) : 0;
  const topMaint = topN(maintenanceByVehicle, 'count', 12);
  const maxM = topMaint[0]?.count ?? 0;
  const minM = topMaint.length ? Math.min(...topMaint.map(e => e.count)) : 0;
  const topCost = topN(maintCostByVehicle, 'cost', 12);
  const maxC = topCost[0]?.cost ?? 0;
  const minC = topCost.length ? Math.min(...topCost.map(e => e.cost)) : 0;
  const topOp = topN(operativeCostByVehicle, (e) => (e.fuel_cost ?? 0) + (e.maint_cost ?? 0), 15);

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Row 1: Fallas + Causas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Vehículos con más fallas */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
              <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Vehículos con más fallas</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Ranking de mantenimientos correctivos por unidad</p>
            </div>
          </div>
          {failuresByVehicle.length === 0 ? empty('Sin registros de fallas correctivas') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topFailures} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="plate" {...AXIS} fontSize={9} height={64} angle={-40} textAnchor="end" interval={0} tickMargin={8} />
                  <YAxis {...AXIS} fontSize={10} width={32} />
                  <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`${v} fallas`, item?.payload?.name ?? '']} />
                  <Bar dataKey="failures" radius={[4, 4, 0, 0]}>
                    {topFailures.map((e, i) => <Cell key={i} fill={severityColor(e.failures, minF, maxF)} />)}
                    <LabelList dataKey="failures" content={(props: any) => <BarTopLabel {...props} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Causas de fallas */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <Wrench className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Principales causas de fallas</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Distribución por categoría mecánica detectada</p>
            </div>
          </div>
          {failureCauses.length === 0 ? empty('Sin datos clasificados de fallas') : (
            <div className="flex flex-col sm:flex-row items-center gap-4 h-72">
              <div className="h-full w-full sm:w-1/2 flex-shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={failureCauses} cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={3} dataKey="count" nameKey="category">
                      {failureCauses.map((_, i) => <Cell key={i} fill={ChartColors.clusters[i % ChartColors.clusters.length]} />)}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-1.5 text-[10px] w-full sm:w-1/2">
                {failureCauses.map((item, i) => (
                  <div key={item.category} className="flex items-center justify-between p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: ChartColors.clusters[i % ChartColors.clusters.length] }} />
                      <span className="text-[var(--text-secondary)] truncate">{item.category}</span>
                    </div>
                    <span className="font-bold text-[var(--text-primary)] font-mono shrink-0 ml-2">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Frecuencia mantenimientos + Costo por vehículo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Frecuencia de mantenimientos */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--warning-subtle)] shrink-0">
              <Award className="h-4 w-4 text-[var(--warning)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Mantenimientos por vehículo</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Total de servicios (preventivo + correctivo) por placa</p>
            </div>
          </div>
          {maintenanceByVehicle.length === 0 ? empty('Sin registros de mantenimientos') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topMaint} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="plate" {...AXIS} fontSize={9} height={64} angle={-40} textAnchor="end" interval={0} tickMargin={8} />
                  <YAxis {...AXIS} fontSize={10} width={32} />
                  <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`${v} servicios`, item?.payload?.name ?? '']} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {topMaint.map((e, i) => <Cell key={i} fill={severityColor(e.count, minM, maxM)} />)}
                    <LabelList dataKey="count" content={(props: any) => <BarTopLabel {...props} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Costo de mantenimiento por vehículo */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--danger-subtle)] shrink-0">
              <DollarSign className="h-4 w-4 text-[var(--danger)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Costo de mantenimiento por vehículo</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Inversión total en taller por unidad — rojo = mayor gasto</p>
            </div>
          </div>
          {maintCostByVehicle.length === 0 ? empty('Sin registros de costos en taller') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCost} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="plate" {...AXIS} fontSize={9} height={64} angle={-40} textAnchor="end" interval={0} tickMargin={8} />
                  <YAxis {...AXIS} fontSize={10} width={44} tickFormatter={(v) => fmtK(v, '$')} />
                  <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`$${Number(v).toLocaleString('es-MX')}`, item?.payload?.name ?? '']} />
                  <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                    {topCost.map((e, i) => <Cell key={i} fill={severityColor(e.cost, minC, maxC)} />)}
                    <LabelList dataKey="cost" content={(props: any) => <BarTopLabel {...props} fmt={(v: number) => fmtK(v, '$')} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Costo Operativo por Vehículo — full width */}
      <div className={ChartCardClass}>
        <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <Calculator className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Costo operativo total por vehículo</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Top 15 unidades: combustible + mantenimiento apilados</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--success-subtle)] border border-emerald-500/20 text-[10px] font-mono text-[var(--success)] font-semibold shrink-0">
            <Info className="h-3 w-3 shrink-0" />
            <span>Combustible ($) + Taller ($)</span>
          </div>
        </div>
        {operativeCostByVehicle.length === 0 ? empty('Sin registros de costo operativo acumulado') : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topOp} margin={{ top: 12, right: 20, left: 52, bottom: 64 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                <XAxis dataKey="plate" {...AXIS} fontSize={9} height={72} angle={-40} textAnchor="end" interval={0} tickMargin={8} />
                <YAxis {...AXIS} fontSize={10} width={52} tickFormatter={(v) => fmtK(v, '$')} />
                <Tooltip {...tip} formatter={(v: any, _n: any) => [`$${Number(v).toLocaleString('es-MX')}`, _n === 'fuel_cost' ? 'Combustible' : 'Taller']} />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                <Bar dataKey="fuel_cost" name="Costo Combustible" stackId="a" fill="#10b981" />
                <Bar dataKey="maint_cost" name="Costo Taller" stackId="a" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaintenanceAnalysis;
