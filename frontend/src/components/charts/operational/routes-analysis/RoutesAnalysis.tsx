import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor } from '../../ChartStyles';
import { Navigation, Clock, Compass } from 'lucide-react';

const topN = (arr: any[], key: string, n: number) =>
  [...arr].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0)).slice(0, n);

const delayColor = (v: number) => (v > 30 ? '#ef4444' : v > 15 ? '#f59e0b' : '#10b981');
const truncate = (val: string, max = 15) => val.length > max ? val.slice(0, max - 1) + '…' : val;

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

interface RoutesAnalysisProps {
  routesTrips: any[];
  routesDelays: any[];
  routesDuration: any[];
}

export const RoutesAnalysis: React.FC<RoutesAnalysisProps> = ({
  routesTrips, routesDelays, routesDuration,
}) => {
  const empty = (msg: string) => (
    <div className="h-64 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <Navigation className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const topTrips = topN(routesTrips, 'trips', 8);
  const maxT = topTrips[0]?.trips ?? 0;
  const minT = topTrips.length ? Math.min(...topTrips.map(e => e.trips)) : 0;
  const topDelays = topN(routesDelays, 'avg_delay_min', 8);
  const topDur = topN(routesDuration, 'avg_duration_min', 8);
  const maxD = topDur[0]?.avg_duration_min ?? 0;
  const minD = topDur.length ? Math.min(...topDur.map(e => e.avg_duration_min)) : 0;

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Rutas más utilizadas — full width */}
      <div className={ChartCardClass}
        data-report-title="Rutas más utilizadas (Viajes)"
        data-report-data={JSON.stringify(routesTrips)}
        data-report-columns={JSON.stringify([{ key: 'name', label: 'Ruta' }, { key: 'trips', label: 'Viajes' }])}
      >
        <div className="flex items-start gap-3 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
            <Navigation className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Rutas más utilizadas</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Volumen de envíos acumulados por trayecto</p>
          </div>
        </div>
        {routesTrips.length === 0 ? empty('Sin registros de viajes por ruta') : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTrips} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                <XAxis dataKey="name" {...AXIS} fontSize={9} height={64} angle={-35} textAnchor="end" interval={0} tickMargin={8} tickFormatter={(v) => truncate(v)} />
                <YAxis {...AXIS} fontSize={10} width={36} />
                <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`${v} viajes`, item?.payload?.name ?? '']} />
                <Bar dataKey="trips" radius={[4, 4, 0, 0]}>
                  {topTrips.map((e, i) => <Cell key={i} fill={severityColor(e.trips, minT, maxT)} />)}
                  <LabelList dataKey="trips" content={(props: any) => <BarTopLabel {...props} />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Row 2: Retrasos + Duración */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Rutas con más retrasos */}
        <div className={ChartCardClass}
          data-report-title="Rutas con más retrasos (minutos)"
          data-report-data={JSON.stringify(routesDelays)}
          data-report-columns={JSON.stringify([{ key: 'name', label: 'Ruta' }, { key: 'avg_delay_min', label: 'Demora Prom. (min)' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--warning-subtle)] shrink-0">
              <Clock className="h-4 w-4 text-[var(--warning)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Rutas con más retrasos</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Demora promedio (min) — rojo &gt;30 min, ámbar 15-30</p>
            </div>
          </div>
          {routesDelays.length === 0 ? empty('Sin demoras registradas por ruta') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topDelays} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="name" {...AXIS} fontSize={9} height={64} angle={-35} textAnchor="end" interval={0} tickMargin={8} tickFormatter={(v) => truncate(v)} />
                  <YAxis {...AXIS} fontSize={10} width={36} tickFormatter={(v) => Math.round(v).toString()} />
                  <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`+${Number(v).toFixed(1)} min`, item?.payload?.name ?? '']} />
                  <Bar dataKey="avg_delay_min" radius={[4, 4, 0, 0]}>
                    {topDelays.map((e, i) => <Cell key={i} fill={delayColor(e.avg_delay_min)} />)}
                    <LabelList dataKey="avg_delay_min" content={(props: any) => <BarTopLabel {...props} fmt={(v: number) => `${v.toFixed(0)}'`} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Duración promedio por ruta */}
        <div className={ChartCardClass}
          data-report-title="Duración promedio por ruta (minutos)"
          data-report-data={JSON.stringify(routesDuration)}
          data-report-columns={JSON.stringify([{ key: 'name', label: 'Ruta' }, { key: 'avg_duration_min', label: 'Duración Prom. (min)' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <Compass className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Duración promedio por ruta</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Tiempo real de viaje en minutos (promedio histórico)</p>
            </div>
          </div>
          {routesDuration.length === 0 ? empty('Sin registros de duración por ruta') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topDur} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="name" {...AXIS} fontSize={9} height={64} angle={-35} textAnchor="end" interval={0} tickMargin={8} tickFormatter={(v) => truncate(v)} />
                  <YAxis {...AXIS} fontSize={10} width={36} tickFormatter={(v) => Math.round(v).toString()} />
                  <Tooltip {...tip} formatter={(v: any, _n: any, item: any) => [`${Number(v).toFixed(1)} min`, item?.payload?.name ?? '']} />
                  <Bar dataKey="avg_duration_min" radius={[4, 4, 0, 0]}>
                    {topDur.map((e, i) => <Cell key={i} fill={severityColor(e.avg_duration_min, minD, maxD)} />)}
                    <LabelList dataKey="avg_duration_min" content={(props: any) => <BarTopLabel {...props} fmt={(v: number) => `${v.toFixed(0)}'`} />} />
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

export default RoutesAnalysis;
