import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass } from '../../ChartStyles';
import { UserCheck } from 'lucide-react';

interface OperatorsAnalysisProps {
  operatorsTrips: any[];
  operatorsDeliveries: any[];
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

export const OperatorsAnalysis: React.FC<OperatorsAnalysisProps> = ({
  operatorsTrips, operatorsDeliveries,
}) => {
  const combinedData: any[] = [];
  operatorsTrips.forEach((t) => {
    const d = operatorsDeliveries.find((del) => del.operador_id === t.operador_id);
    combinedData.push({ name: t.name || 'Desconocido', trips: t.trips || 0, deliveries: d ? d.deliveries : 0 });
  });
  operatorsDeliveries.forEach((d) => {
    const exists = combinedData.find((item) => item.name === (d.name || 'Desconocido'));
    if (!exists) combinedData.push({ name: d.name || 'Desconocido', trips: 0, deliveries: d.deliveries || 0 });
  });
  combinedData.sort((a, b) => b.deliveries - a.deliveries);

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Performance chart */}
      <div className={ChartCardClass}>
        <div className="flex items-start gap-3 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
            <UserCheck className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Rendimiento de Operadores</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Viajes asignados (azul) vs entregas exitosas (verde) por operador</p>
          </div>
        </div>
        {combinedData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
            <UserCheck className="h-8 w-8 opacity-25 mb-1" /><span>Sin registros de rendimiento de operadores</span>
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={combinedData.slice(0, 10)} margin={{ top: 24, right: 20, left: 12, bottom: 56 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                <XAxis dataKey="name" {...AXIS} fontSize={9} height={64} angle={-35} textAnchor="end" interval={0} tickMargin={8} tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis {...AXIS} fontSize={10} width={36} />
                <Tooltip {...tip} />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                <Bar dataKey="trips" name="Viajes Asignados" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="trips" content={(props: any) => <BarTopLabel {...props} />} />
                </Bar>
                <Bar dataKey="deliveries" name="Entregas Exitosas" fill="#10b981" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="deliveries" content={(props: any) => <BarTopLabel {...props} />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Insight cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <h5 className="text-xs font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--info)]" />
            ¿Por qué medir Viajes vs Entregas?
          </h5>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            Separar los viajes asignados de las entregas exitosas permite auditar la efectividad de cada operador.
            Una brecha grande entre ambos indicadores señala un alto índice de cancelaciones, rechazos o incidencias en tránsito.
          </p>
        </div>
        <div className="p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <h5 className="text-xs font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
            Criterio de Medición
          </h5>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            Viajes asignados = todos los estados (PENDING, EN_RUTA, CANCELADO…).
            Entregas exitosas = exclusivamente despachos en estado{' '}
            <span className="font-semibold text-[var(--success)] font-mono">ENTREGADO</span> o{' '}
            <span className="font-semibold text-[var(--success)] font-mono">COMPLETADO</span>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OperatorsAnalysis;
