import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList
} from 'recharts';
import { ChartColors, ChartCardClass } from '../../ChartStyles';
import { Package, AlertTriangle, Fuel } from 'lucide-react';

interface ServiceDemandAnalysisProps {
  serviceTypeDemand: any[];
  delayCausesRanking: any[];
  fuelCostByRoute: any[];
}

const BarEndLabel = ({ x, y, width, height, value, fmt }: any) => {
  if (value == null) return null;
  return (
    <text x={(x ?? 0) + (width ?? 0) + 6} y={(y ?? 0) + (height ?? 0) / 2 + 1}
      textAnchor="start" dominantBaseline="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {fmt ? fmt(value) : value}
    </text>
  );
};

const BarTopLabel = ({ x, y, width, value, fmt }: any) => {
  if (value == null) return null;
  return (
    <text x={(x ?? 0) + (width ?? 0) / 2} y={(y ?? 0) - 6}
      textAnchor="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {fmt ? fmt(value) : value}
    </text>
  );
};

const fmtK = (v: number, p = '') => v >= 1000 ? `${p}${(v / 1000).toFixed(0)}k` : `${p}${v}`;

const tip = {
  contentStyle: { backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-base)', borderRadius: '10px', padding: '10px 14px', fontSize: '11px' },
  labelStyle: { color: 'var(--text-primary)', fontWeight: 700 },
  cursor: { fill: 'rgba(255,255,255,0.03)' },
};

export const ServiceDemandAnalysis: React.FC<ServiceDemandAnalysisProps> = ({
  serviceTypeDemand, delayCausesRanking, fuelCostByRoute,
}) => {
  const empty = (msg: string) => (
    <div className="h-52 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
      <Package className="h-8 w-8 opacity-25 mb-1" /><span>{msg}</span>
    </div>
  );

  const costData = fuelCostByRoute.map(r => ({
    ...r,
    displayName: r.name ? String(r.name).slice(0, 22) : 'Ruta sin nombre',
  }));

  const AXIS = { stroke: ChartColors.textMuted, tick: { fill: ChartColors.textMuted } };

  return (
    <div className="space-y-6">
      {/* Row 1: Tipo de servicio + Causas de retraso */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Demanda por tipo de servicio */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-subtle)] shrink-0">
              <Package className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Demanda por tipo de servicio</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Tipos de carga con mayor solicitud en el periodo</p>
            </div>
          </div>
          {serviceTypeDemand.length === 0 ? empty('Sin entregas registradas') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceTypeDemand} layout="vertical" margin={{ top: 8, right: 56, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="cargo_type" type="category" {...AXIS} fontSize={10} width={95} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} entregas`, 'Cantidad']} />
                  <Bar dataKey="count" name="Entregas" fill="#6366f1" radius={[0, 4, 4, 0]}>
                    <LabelList dataKey="count" content={(props: any) => <BarEndLabel {...props} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Causas de retraso */}
        <div className={ChartCardClass}>
          <div className="flex items-start gap-3 mb-6">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--warning-subtle)] shrink-0">
              <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Principales causas de retraso</h4>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Despachos retrasados clasificados por causa reportada</p>
            </div>
          </div>
          {delayCausesRanking.length === 0 ? empty('Sin entregas retrasadas en el periodo') : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={delayCausesRanking} layout="vertical" margin={{ top: 8, right: 56, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="causa" type="category" {...AXIS} fontSize={10} width={100} />
                  <Tooltip {...tip} formatter={(v: any) => [`${v} demoras`, 'Cantidad']} />
                  <Bar dataKey="count" name="Demoras" fill="#f59e0b" radius={[0, 4, 4, 0]}>
                    <LabelList dataKey="count" content={(props: any) => <BarEndLabel {...props} />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Costo de combustible por ruta — full width */}
      <div className={ChartCardClass}>
        <div className="flex items-start gap-3 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--danger-subtle)] shrink-0">
            <Fuel className="h-4 w-4 text-[var(--danger)]" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Costo de combustible por ruta</h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Top rutas por gasto acumulado en cargas aprobadas</p>
          </div>
        </div>
        {costData.length === 0 ? empty('Sin combustible atribuible a rutas') : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costData} margin={{ top: 24, right: 20, left: 20, bottom: 52 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                <XAxis dataKey="displayName" {...AXIS} fontSize={9} height={60} angle={-35} textAnchor="end" interval={0} tickMargin={8} />
                <YAxis {...AXIS} fontSize={10} width={48} tickFormatter={(v) => fmtK(v, '$')} />
                <Tooltip {...tip} formatter={(v: any) => [`$${Number(v).toLocaleString('es-MX', { maximumFractionDigits: 0 })}`, 'Costo']} />
                <Bar dataKey="cost" name="Gasto combustible" fill="#fb7185" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="cost" content={(props: any) => <BarTopLabel {...props} fmt={(v: number) => fmtK(v, '$')} />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceDemandAnalysis;
