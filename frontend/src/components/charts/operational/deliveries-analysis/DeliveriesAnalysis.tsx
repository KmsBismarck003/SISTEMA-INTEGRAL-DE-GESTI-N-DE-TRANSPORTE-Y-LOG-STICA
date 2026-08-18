import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor } from '../../ChartStyles';
import { Truck, CheckCircle2, AlertCircle } from 'lucide-react';

interface DeliveriesAnalysisProps {
  deliveriesByMonth: any[];
  completedVsIncidents: { completed: number; incidents: number };
  delayedDeliveries: { delayed: number; on_time: number };
}

const BarTopLabel = ({ x, y, width, value }: any) => {
  if (value == null) return null;
  return (
    <text x={(x ?? 0) + (width ?? 0) / 2} y={(y ?? 0) - 6}
      textAnchor="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {value}
    </text>
  );
};

const tip = {
  contentStyle: { backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-base)', borderRadius: '10px', padding: '10px 14px', fontSize: '11px' },
  labelStyle: { color: 'var(--text-primary)', fontWeight: 700 },
  cursor: { fill: 'rgba(255,255,255,0.03)' },
};

const RADIAN = Math.PI / 180;
const PieInlineLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, name }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (!value) return null;
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>
      {value.toLocaleString()}
    </text>
  );
};

export const DeliveriesAnalysis: React.FC<DeliveriesAnalysisProps> = ({
  deliveriesByMonth, completedVsIncidents, delayedDeliveries,
}) => {
  const empty = (msg: string) => (
    <div className="h-48 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <Truck className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const maxD = deliveriesByMonth[0]?.count ?? 0;
  const minD = deliveriesByMonth.length ? Math.min(...deliveriesByMonth.map(e => e.count)) : 0;

  const cvData = [
    { name: 'Entregas Concluidas', value: completedVsIncidents.completed, color: '#10b981' },
    { name: 'Con Incidencias', value: completedVsIncidents.incidents, color: '#ef4444' },
  ].filter(i => i.value > 0);

  const delayData = [
    { name: 'A Tiempo', value: delayedDeliveries.on_time, color: '#10b981' },
    { name: 'Con Retraso', value: delayedDeliveries.delayed, color: '#f59e0b' },
  ].filter(i => i.value > 0);

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Entregas por mes — full width */}
      <div className={ChartCardClass}>
        <div className="flex items-start gap-3 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
            <Truck className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Entregas por mes</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Total de despachos registrados mensualmente</p>
          </div>
        </div>
        {deliveriesByMonth.length === 0 ? empty('Sin registros de entregas mensuales') : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deliveriesByMonth} margin={{ top: 24, right: 20, left: 20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                <XAxis dataKey="year_month" {...AXIS} fontSize={9} height={48} angle={-35} textAnchor="end" interval={0} tickMargin={8} />
                <YAxis {...AXIS} fontSize={10} width={40} />
                <Tooltip {...tip} formatter={(v: any) => [`${v} entregas`, 'Cantidad']} />
                <Bar dataKey="count" name="Entregas" radius={[4, 4, 0, 0]}>
                  {deliveriesByMonth.map((e, i) => <Cell key={i} fill={severityColor(e.count, minD, maxD)} />)}
                  <LabelList dataKey="count" content={(props: any) => <BarTopLabel {...props} />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Row 2: Donut charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Completadas vs Incidencias */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--danger-subtle)] shrink-0">
              <AlertCircle className="h-4 w-4 text-[var(--danger)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Completadas vs Incidencias</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Proporción de entregas exitosas frente a incidentes</p>
            </div>
          </div>
          {cvData.length === 0 ? empty('Sin datos para comparar') : (
            <div className="flex flex-col items-center gap-5">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={cvData} cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={3} dataKey="value" labelLine={false} label={PieInlineLabel}>
                      {cvData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full text-xs">
                <div className="p-3 rounded-lg bg-[var(--success-subtle)] border border-emerald-500/20 text-[var(--success)] flex items-center justify-between font-semibold">
                  <span>Concluidas:</span>
                  <span className="font-extrabold text-sm">{completedVsIncidents.completed.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-[var(--danger-subtle)] border border-rose-500/20 text-[var(--danger)] flex items-center justify-between font-semibold">
                  <span>Incidencias:</span>
                  <span className="font-extrabold text-sm">{completedVsIncidents.incidents.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* A tiempo vs retraso */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Puntualidad (A Tiempo vs Retraso)</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Cumplimiento en los despachos finalizados</p>
            </div>
          </div>
          {delayData.length === 0 ? empty('Sin entregas completadas en este periodo') : (
            <div className="flex flex-col items-center gap-5">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={delayData} cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={3} dataKey="value" labelLine={false} label={PieInlineLabel}>
                      {delayData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full text-xs">
                <div className="p-3 rounded-lg bg-[var(--success-subtle)] border border-emerald-500/20 text-[var(--success)] flex items-center justify-between font-semibold">
                  <span>A Tiempo:</span>
                  <span className="font-extrabold text-sm">{delayedDeliveries.on_time.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-[var(--warning-subtle)] border border-amber-500/20 text-[var(--warning)] flex items-center justify-between font-semibold">
                  <span>Con Retraso:</span>
                  <span className="font-extrabold text-sm">{delayedDeliveries.delayed.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeliveriesAnalysis;
