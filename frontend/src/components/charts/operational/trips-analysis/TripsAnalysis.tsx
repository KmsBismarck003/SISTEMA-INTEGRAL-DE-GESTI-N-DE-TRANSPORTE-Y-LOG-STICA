import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, AreaChart, Area, Cell, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor } from '../../ChartStyles';
import { Calendar, Layers, Clock, Sun } from 'lucide-react';

interface TripsAnalysisProps {
  tripsByMonth: any[];
  tripsByPlant: any[];
  tripsByDayOfWeek: any[];
  tripsByHour: any[];
}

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

export const TripsAnalysis: React.FC<TripsAnalysisProps> = ({
  tripsByMonth, tripsByPlant, tripsByDayOfWeek, tripsByHour,
}) => {
  const empty = (msg: string) => (
    <div className="h-64 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <Layers className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const maxPlant = tripsByPlant[0]?.count ?? 0;
  const minPlant = tripsByPlant.length ? Math.min(...tripsByPlant.map(e => e.count)) : 0;
  const maxDay = tripsByDayOfWeek[0]?.count ?? 0;
  const minDay = tripsByDayOfWeek.length ? Math.min(...tripsByDayOfWeek.map(e => e.count)) : 0;

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Row 1: Tendencia mensual + Por planta */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Viajes por mes */}
        <div className={ChartCardClass}
          data-report-title="Viajes realizados por mes"
          data-report-data={JSON.stringify(tripsByMonth)}
          data-report-columns={JSON.stringify([{ key: 'year_month', label: 'Mes' }, { key: 'count', label: 'Viajes' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
              <Calendar className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Viajes por mes</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Evolución del volumen de envíos a lo largo del tiempo</p>
            </div>
          </div>
          {tripsByMonth.length === 0 ? empty('Sin datos de viajes por mes') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tripsByMonth} margin={{ top: 24, right: 20, left: 20, bottom: 48 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="year_month" {...AXIS} fontSize={9} height={56} angle={-40} textAnchor="end" interval={0} tickMargin={8} />
                  <YAxis {...AXIS} fontSize={10} width={36} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} viajes`, 'Cantidad']} />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                  <Line name="Cantidad de Viajes" type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ r: 3 }}>
                    <LabelList dataKey="count" position="top" style={{ fill: ChartColors.textMuted, fontSize: 9, fontWeight: 600 }} />
                  </Line>
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Viajes por planta */}
        <div className={ChartCardClass}
          data-report-title="Viajes por planta"
          data-report-data={JSON.stringify(tripsByPlant)}
          data-report-columns={JSON.stringify([{ key: 'plant', label: 'Planta' }, { key: 'count', label: 'Viajes' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--success-subtle)] shrink-0">
              <Layers className="h-4 w-4 text-[var(--success)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Viajes por planta</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Carga de trabajo distribuida por centro operativo</p>
            </div>
          </div>
          {tripsByPlant.length === 0 ? empty('Sin datos de viajes por planta') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tripsByPlant} layout="vertical" margin={{ top: 8, right: 64, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="plant" type="category" {...AXIS} fontSize={9} width={115} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} viajes`, 'Cantidad']} />
                  <Bar dataKey="count" name="Viajes" radius={[0, 4, 4, 0]}>
                    {tripsByPlant.map((e, i) => <Cell key={i} fill={severityColor(e.count, minPlant, maxPlant)} />)}
                    <LabelList dataKey="count" content={<BarEndLabel />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Día de semana + Actividad horaria */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Viajes por día */}
        <div className={ChartCardClass}
          data-report-title="Viajes por día de la semana"
          data-report-data={JSON.stringify(tripsByDayOfWeek)}
          data-report-columns={JSON.stringify([{ key: 'name', label: 'Día' }, { key: 'count', label: 'Viajes' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--warning-subtle)] shrink-0">
              <Clock className="h-4 w-4 text-[var(--warning)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Viajes por día de la semana</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Días con mayor pico de actividad operativa</p>
            </div>
          </div>
          {tripsByDayOfWeek.length === 0 ? empty('Sin datos de viajes por día') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tripsByDayOfWeek} margin={{ top: 24, right: 20, left: 12, bottom: 32 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="name" {...AXIS} fontSize={10} height={36} tickMargin={6} />
                  <YAxis {...AXIS} fontSize={10} width={36} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} viajes`, 'Cantidad']} />
                  <Bar dataKey="count" name="Viajes" radius={[4, 4, 0, 0]}>
                    {tripsByDayOfWeek.map((e, i) => <Cell key={i} fill={severityColor(e.count, minDay, maxDay)} />)}
                    <LabelList dataKey="count" content={(props: any) => <BarTopLabel {...props} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Actividad por horario */}
        <div className={ChartCardClass}
          data-report-title="Actividad por horario de salida"
          data-report-data={JSON.stringify(tripsByHour)}
          data-report-columns={JSON.stringify([{ key: 'scheduled_hour', label: 'Hora' }, { key: 'count', label: 'Salidas' }])}
        >
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--danger-subtle)] shrink-0">
              <Sun className="h-4 w-4 text-[var(--danger)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Actividad por horario de salida</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Distribución horaria de despachos programados</p>
            </div>
          </div>
          {tripsByHour.length === 0 ? empty('Sin datos de actividad por horario') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={tripsByHour} margin={{ top: 24, right: 20, left: 20, bottom: 32 }}>
                  <defs>
                    <linearGradient id="hourGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis dataKey="scheduled_hour" {...AXIS} fontSize={10} height={36} tickMargin={6} />
                  <YAxis {...AXIS} fontSize={10} width={36} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} salidas`, 'Cantidad']} />
                  <Area name="Salidas Programadas" type="monotone" dataKey="count" stroke="#f43f5e" fill="url(#hourGrad)" strokeWidth={2}>
                    <LabelList dataKey="count" position="top" style={{ fill: ChartColors.textMuted, fontSize: 9, fontWeight: 600 }} />
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TripsAnalysis;
