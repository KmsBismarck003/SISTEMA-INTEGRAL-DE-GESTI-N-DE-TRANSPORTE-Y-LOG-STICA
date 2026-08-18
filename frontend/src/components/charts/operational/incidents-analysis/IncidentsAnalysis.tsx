import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, LabelList, Cell
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor } from '../../ChartStyles';
import { AlertTriangle, TrendingDown, Truck, Compass } from 'lucide-react';

const topN = (arr: any[], key: string, n: number) =>
  [...arr].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0)).slice(0, n);

const BarEndLabel = ({ x, y, width, height, value }: any) => {
  if (value == null) return null;
  return (
    <text x={(x ?? 0) + (width ?? 0) + 6} y={(y ?? 0) + (height ?? 0) / 2 + 1}
      textAnchor="start" dominantBaseline="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {value}
    </text>
  );
};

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

interface IncidentsAnalysisProps {
  incidentsFrequent: any[];
  incidentsByMonth: any[];
  incidentsByVehicle: any[];
  incidentsByRoute: any[];
}

export const IncidentsAnalysis: React.FC<IncidentsAnalysisProps> = ({
  incidentsFrequent, incidentsByMonth, incidentsByVehicle, incidentsByRoute,
}) => {
  const empty = (msg: string) => (
    <div className="h-64 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <AlertTriangle className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const topVehicle = topN(incidentsByVehicle, 'count', 12);
  const maxV = topVehicle[0]?.count ?? 0;
  const minV = topVehicle.length ? Math.min(...topVehicle.map(e => e.count)) : 0;
  const maxF = incidentsFrequent[0]?.count ?? 0;
  const minF = incidentsFrequent.length ? Math.min(...incidentsFrequent.map(e => e.count)) : 0;
  const maxR = incidentsByRoute[0]?.count ?? 0;
  const minR = incidentsByRoute.length ? Math.min(...incidentsByRoute.map(e => e.count)) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tipos más frecuentes */}
        <div className={ChartCardClass} data-report-title="Incidencias más frecuentes">
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
              <AlertTriangle className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Incidencias más frecuentes</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Ranking por tipo de incidente en bitácora</p>
            </div>
          </div>
          {incidentsFrequent.length === 0 ? empty('Sin incidencias en el periodo') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incidentsFrequent} layout="vertical" margin={{ top: 8, right: 56, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="type" type="category" stroke={ChartColors.textMuted} fontSize={10} width={120} tick={{ fill: ChartColors.textMuted }} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} incidentes`, 'Frecuencia']} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {incidentsFrequent.map((e, i) => <Cell key={i} fill={severityColor(e.count, minF, maxF)} />)}
                    <LabelList dataKey="count" content={<BarEndLabel />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Tendencia mensual */}
        <div className={ChartCardClass} data-report-title="Incidencias por mes">
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <TrendingDown className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Incidencias por mes</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Evolución mensual de incidentes reportados</p>
            </div>
          </div>
          {incidentsByMonth.length === 0 ? empty('Sin registros mensuales') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={incidentsByMonth} margin={{ top: 24, right: 20, left: 20, bottom: 48 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="year_month" stroke={ChartColors.textMuted} fontSize={9} height={56} angle={-40} textAnchor="end" interval={0} tickMargin={8} tick={{ fill: ChartColors.textMuted }} />
                  <YAxis stroke={ChartColors.textMuted} fontSize={10} width={32} tick={{ fill: ChartColors.textMuted }} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} incidentes`, 'Cantidad']} />
                  <Line name="Incidentes" type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ r: 3 }}>
                    <LabelList dataKey="count" position="top" style={{ fill: ChartColors.textMuted, fontSize: 9, fontWeight: 600 }} />
                  </Line>
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Por vehículo */}
        <div className={ChartCardClass} data-report-title="Incidencias por vehículo">
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--warning-subtle)] shrink-0">
              <Truck className="h-4 w-4 text-[var(--warning)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Incidencias por vehículo</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Unidades críticas — rojo = mayor acumulado</p>
            </div>
          </div>
          {incidentsByVehicle.length === 0 ? empty('Sin vehículos con incidencias') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topVehicle} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="plate" stroke={ChartColors.textMuted} fontSize={9} height={64} angle={-40} textAnchor="end" interval={0} tickMargin={8} tick={{ fill: ChartColors.textMuted }} />
                  <YAxis stroke={ChartColors.textMuted} fontSize={10} width={32} tick={{ fill: ChartColors.textMuted }} />
                  <Tooltip {...tip} formatter={(value: any, _n: any, item: any) => [`${value} incidentes`, item?.payload?.name ?? '']} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {topVehicle.map((e, i) => <Cell key={i} fill={severityColor(e.count, minV, maxV)} />)}
                    <LabelList dataKey="count" content={<BarTopLabel />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Por ruta */}
        <div className={ChartCardClass} data-report-title="Incidencias por ruta">
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--danger-subtle)] shrink-0">
              <Compass className="h-4 w-4 text-[var(--danger)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Incidencias por ruta</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Trayectos críticos — rojo = más problemático</p>
            </div>
          </div>
          {incidentsByRoute.length === 0 ? empty('Sin rutas con incidencias') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incidentsByRoute} layout="vertical" margin={{ top: 8, right: 56, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" stroke={ChartColors.textMuted} fontSize={10} width={135} tick={{ fill: ChartColors.textMuted }} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} incidentes`, 'Ruta']} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {incidentsByRoute.map((e, i) => <Cell key={i} fill={severityColor(e.count, minR, maxR)} />)}
                    <LabelList dataKey="count" content={<BarEndLabel />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IncidentsAnalysis;
