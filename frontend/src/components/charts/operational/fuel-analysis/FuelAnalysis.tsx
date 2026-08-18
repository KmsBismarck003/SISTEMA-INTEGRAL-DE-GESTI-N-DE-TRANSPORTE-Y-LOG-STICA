import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
  ReferenceLine,
  AreaChart,
  Area,
  Cell,
} from 'recharts';
import { ChartColors, ChartCardClass, severityColor, chartHeights } from '../../ChartStyles';
import { DollarSign, Fuel, AlertOctagon, TrendingUp, Info } from 'lucide-react';

// ─── helpers ────────────────────────────────────────────────────────────────
const topN = (arr: any[], key: string | ((e: any) => number), n: number) =>
  [...arr]
    .sort(
      (a, b) =>
        (typeof key === 'function' ? key(b) : (b[key] ?? 0)) -
        (typeof key === 'function' ? key(a) : (a[key] ?? 0))
    )
    .slice(0, n);

const fmtK = (val: number, prefix = '') =>
  val >= 1_000 ? `${prefix}${(val / 1000).toFixed(0)}k` : `${prefix}${val}`;

// ─── shared sub-components ───────────────────────────────────────────────────
const CardHeader = ({
  icon,
  iconBg,
  iconColor,
  title,
  description,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}) => (
  <div className="flex items-start gap-4 mb-8">
    <div
      className={`flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${iconBg}`}
    >
      <span className={iconColor}>{icon}</span>
    </div>
    <div className="min-w-0">
      <h4 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">{title}</h4>
      <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed">{description}</p>
    </div>
  </div>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="h-72 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-3">
    <Fuel className="h-10 w-10 opacity-20" />
    <span>{message}</span>
  </div>
);

// ─── custom label renderers ──────────────────────────────────────────────────
const AreaDotLabel = ({ x, y, value }: any) => {
  if (value == null) return null;
  return (
    <text x={x} y={y - 10} textAnchor="middle" fill={ChartColors.textMuted} fontSize={9} fontWeight={600}>
      {fmtK(value, '$')}
    </text>
  );
};

const BarTopLabel = ({
  x, y, width, value, formatter,
}: { x?: number; y?: number; width?: number; value?: any; formatter?: (v: any) => string }) => {
  if (value == null) return null;
  return (
    <text
      x={(x ?? 0) + (width ?? 0) / 2}
      y={(y ?? 0) - 6}
      textAnchor="middle"
      fill={ChartColors.textMuted}
      fontSize={9}
      fontWeight={600}
    >
      {formatter ? formatter(value) : value}
    </text>
  );
};

const HBarEndLabel = ({
  x, y, width, height, value, formatter,
}: { x?: number; y?: number; width?: number; height?: number; value?: any; formatter?: (v: any) => string }) => {
  if (value == null) return null;
  const isNeg = (value as number) < 0;
  const labelX = isNeg ? (x ?? 0) + (width ?? 0) - 4 : (x ?? 0) + (width ?? 0) + 4;
  return (
    <text
      x={labelX}
      y={(y ?? 0) + (height ?? 0) / 2 + 1}
      textAnchor={isNeg ? 'end' : 'start'}
      dominantBaseline="middle"
      fill={ChartColors.textMuted}
      fontSize={9}
      fontWeight={600}
    >
      {formatter ? formatter(value) : value}
    </text>
  );
};

const tooltipBase = {
  contentStyle: {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-base)',
    borderRadius: '10px',
    padding: '10px 14px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
    fontSize: '11px',
  },
  labelStyle: { color: 'var(--text-primary)', fontWeight: 700, marginBottom: 4 },
  cursor: { fill: 'rgba(255,255,255,0.04)' },
};

// ─── chart margin presets ────────────────────────────────────────────────────
const MARGIN_AREA  = { top: 32, right: 32, left: 56, bottom: 56 };
const MARGIN_BAR_V = { top: 36, right: 32, left: 60, bottom: 60 };
const MARGIN_BAR_H = { top: 12, right: 72, left: 12, bottom: 32 };

// ─── axis shared props ────────────────────────────────────────────────────────
const axisProps = {
  stroke: ChartColors.textMuted,
  tick: { fill: ChartColors.textMuted, fontSize: 10 },
};

const axisLabel = (value: string, angle: number, position: any, offset: number) => ({
  value,
  angle,
  position,
  offset,
  fill: ChartColors.textMuted,
  style: { fontSize: '9px', fontWeight: 600 },
});

// ─── interfaces ──────────────────────────────────────────────────────────────
interface FuelAnalysisProps {
  fuelSpentByMonth: any[];
  consumptionByVehicle: any[];
  fuelCostByVehicle: any[];
  fuelEfficiency: any[];
  abnormalConsumption: any[];
}

// ─── component ───────────────────────────────────────────────────────────────
export const FuelAnalysis: React.FC<FuelAnalysisProps> = ({
  fuelSpentByMonth,
  consumptionByVehicle,
  fuelCostByVehicle,
  fuelEfficiency,
  abnormalConsumption,
}) => {
  const topConsumption = topN(consumptionByVehicle, 'liters', 12);
  const maxConsumption = topConsumption[0]?.liters ?? 0;
  const minConsumption = topConsumption.length ? Math.min(...topConsumption.map((e) => e.liters)) : 0;

  const topFuelCost = topN(fuelCostByVehicle, 'cost', 12);
  const maxFuelCost = topFuelCost[0]?.cost ?? 0;
  const minFuelCost = topFuelCost.length ? Math.min(...topFuelCost.map((e) => e.cost)) : 0;

  const topEfficiency = [...fuelEfficiency]
    .sort((a, b) => (a.avg_efficiency ?? 0) - (b.avg_efficiency ?? 0))
    .slice(0, 10);
  const minEff = topEfficiency.length ? Math.min(...topEfficiency.map((e) => e.avg_efficiency)) : 0;
  const maxEff = topEfficiency.length ? Math.max(...topEfficiency.map((e) => e.avg_efficiency)) : 0;

  // PDF export metadata
  const fuelMonthCols   = [{ key: 'year_month', label: 'Mes' }, { key: 'cost', label: 'Costo Total ($)' }];
  const consumptionCols = [{ key: 'plate', label: 'Placa' }, { key: 'name', label: 'Vehículo' }, { key: 'liters', label: 'Litros' }];
  const fuelCostCols    = [{ key: 'plate', label: 'Placa' }, { key: 'name', label: 'Vehículo' }, { key: 'cost', label: 'Costo ($)' }];
  const efficiencyCols  = [{ key: 'plate', label: 'Placa' }, { key: 'name', label: 'Vehículo' }, { key: 'avg_efficiency', label: 'Eficiencia (km/L)' }];
  const abnormalCols    = [
    { key: 'plate', label: 'Placa' }, { key: 'name', label: 'Vehículo' },
    { key: 'type', label: 'Tipo' }, { key: 'avg_efficiency', label: 'Eficiencia Real (km/L)' },
    { key: 'baseline', label: 'Límite Estándar (km/L)' }, { key: 'deviation', label: 'Desviación (%)' },
    { key: 'label', label: 'Estado' },
  ];

  return (
    <div className="space-y-8">
      {/* ── Grid of the first 4 charts ─────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-8">

        {/* 1 · Gasto mensual */}
        <div
          className={`${ChartCardClass} p-6 sm:p-8`}
          data-report-title="Gasto de combustible por mes"
          data-report-data={JSON.stringify(fuelSpentByMonth)}
          data-report-columns={JSON.stringify(fuelMonthCols)}
        >
          <CardHeader
            icon={<DollarSign className="h-4 w-4" />}
            iconBg="bg-[var(--accent-subtle)]"
            iconColor="text-[var(--accent)]"
            title="Gasto de combustible por mes ($)"
            description="Total monetario invertido en carga de combustible mensual"
          />

          {fuelSpentByMonth.length === 0 ? (
            <EmptyState message="No hay registros de gasto mensual de combustible" />
          ) : (
            <div className="h-80 sm:h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fuelSpentByMonth} margin={MARGIN_AREA}>
                  <defs>
                    <linearGradient id="fuelCostGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis
                    dataKey="year_month"
                    {...axisProps}
                    height={60}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    tickMargin={8}
                    label={axisLabel('Mes de Registro', 0, 'insideBottom', -10)}
                  />
                  <YAxis
                    {...axisProps}
                    width={68}
                    tickFormatter={(v) => fmtK(v, '$')}
                    label={axisLabel('Costo ($)', -90, 'insideLeft', -8)}
                  />
                  <Tooltip
                    {...tooltipBase}
                    formatter={(value: any) => [
                      `$${Number(value).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`,
                      'Costo Total',
                    ]}
                    itemStyle={{ color: '#818cf8', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '12px' }} />
                  <Area
                    name="Costo de Combustible"
                    type="monotone"
                    dataKey="cost"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#fuelCostGrad)"
                    activeDot={{ r: 6 }}
                    dot={{ r: 3 }}
                  >
                    <LabelList dataKey="cost" content={<AreaDotLabel />} />
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2 · Consumo por vehículo (litros) */}
        <div
          className={`${ChartCardClass} p-6 sm:p-8`}
          data-report-title="Consumo de combustible por vehículo (Litros)"
          data-report-data={JSON.stringify(consumptionByVehicle)}
          data-report-columns={JSON.stringify(consumptionCols)}
        >
          <CardHeader
            icon={<Fuel className="h-4 w-4" />}
            iconBg="bg-[var(--success-subtle)]"
            iconColor="text-[var(--success)]"
            title="Consumo de combustible por vehículo (Litros)"
            description="Top 12 unidades con mayor volumen de carga — rojo = mayor consumo"
          />

          {consumptionByVehicle.length === 0 ? (
            <EmptyState message="No hay registros de litros consumidos" />
          ) : (
            <div className="h-80 sm:h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topConsumption} margin={MARGIN_BAR_V}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis
                    dataKey="plate"
                    {...axisProps}
                    height={68}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    tickMargin={8}
                    label={axisLabel('Vehículo (Placa)', 0, 'insideBottom', -12)}
                  />
                  <YAxis
                    {...axisProps}
                    width={70}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k L` : `${v} L`)}
                    label={axisLabel('Consumo (L)', -90, 'insideLeft', -8)}
                  />
                  <Tooltip
                    {...tooltipBase}
                    formatter={(value: any, _n: any, item: any) => [
                      `${Number(value).toFixed(1)} L`,
                      item?.payload?.name ?? _n ?? '',
                    ]}
                    itemStyle={{ color: '#10b981', fontSize: '11px' }}
                  />
                  <Bar dataKey="liters" radius={[4, 4, 0, 0]}>
                    {topConsumption.map((entry, i) => (
                      <Cell key={`lc-${i}`} fill={severityColor(entry.liters, minConsumption, maxConsumption)} />
                    ))}
                    <LabelList
                      dataKey="liters"
                      content={(props: any) => (
                        <BarTopLabel
                          {...props}
                          formatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`}
                        />
                      )}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3 · Costo por vehículo */}
        <div
          className={`${ChartCardClass} p-6 sm:p-8`}
          data-report-title="Costo de combustible por vehículo"
          data-report-data={JSON.stringify(fuelCostByVehicle)}
          data-report-columns={JSON.stringify(fuelCostCols)}
        >
          <CardHeader
            icon={<DollarSign className="h-4 w-4" />}
            iconBg="bg-[var(--warning-subtle)]"
            iconColor="text-[var(--warning)]"
            title="Costo de combustible por vehículo ($)"
            description="Top 12 unidades con mayor gasto — rojo = mayor costo"
          />

          {fuelCostByVehicle.length === 0 ? (
            <EmptyState message="No hay registros de costo por vehículo" />
          ) : (
            <div className="h-80 sm:h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topFuelCost} margin={MARGIN_BAR_V}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis
                    dataKey="plate"
                    {...axisProps}
                    height={68}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    tickMargin={8}
                    label={axisLabel('Vehículo (Placa)', 0, 'insideBottom', -12)}
                  />
                  <YAxis
                    {...axisProps}
                    width={70}
                    tickFormatter={(v) => fmtK(v, '$')}
                    label={axisLabel('Costo ($)', -90, 'insideLeft', -8)}
                  />
                  <Tooltip
                    {...tooltipBase}
                    formatter={(value: any, _n: any, item: any) => [
                      `$${Number(value).toLocaleString('es-MX')}`,
                      item?.payload?.name ?? _n ?? '',
                    ]}
                    itemStyle={{ color: '#f59e0b', fontSize: '11px' }}
                  />
                  <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                    {topFuelCost.map((entry, i) => (
                      <Cell key={`fc-${i}`} fill={severityColor(entry.cost, minFuelCost, maxFuelCost)} />
                    ))}
                    <LabelList
                      dataKey="cost"
                      content={(props: any) => (
                        <BarTopLabel
                          {...props}
                          formatter={(v: number) => fmtK(v, '$')}
                        />
                      )}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4 · Eficiencia (km/L) */}
        <div
          className={`${ChartCardClass} p-6 sm:p-8`}
          data-report-title="Eficiencia de combustible (Rendimiento promedio km/L)"
          data-report-data={JSON.stringify(fuelEfficiency)}
          data-report-columns={JSON.stringify(efficiencyCols)}
        >
          <CardHeader
            icon={<TrendingUp className="h-4 w-4" />}
            iconBg="bg-[var(--accent-subtle)]"
            iconColor="text-[var(--accent)]"
            title="Eficiencia de combustible — Rendimiento promedio (km/L)"
            description="Top 10 unidades con menor rendimiento — rojo = el peor del grupo, azul = el menos deficiente"
          />

          {fuelEfficiency.length === 0 ? (
            <EmptyState message="No hay registros de rendimiento/eficiencia" />
          ) : (
            <div className="h-80 sm:h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topEfficiency} margin={MARGIN_BAR_V}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis
                    dataKey="plate"
                    {...axisProps}
                    height={68}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    tickMargin={8}
                    label={axisLabel('Vehículo (Placa)', 0, 'insideBottom', -12)}
                  />
                  <YAxis
                    {...axisProps}
                    width={74}
                    domain={[0, 'dataMax + 1']}
                    tickFormatter={(v) => `${v} km/L`}
                    label={axisLabel('Rendimiento (km/L)', -90, 'insideLeft', -8)}
                  />
                  <Tooltip
                    {...tooltipBase}
                    formatter={(value: any, _n: any, item: any) => [
                      `${Number(value).toFixed(2)} km/L`,
                      item?.payload?.name ?? _n ?? '',
                    ]}
                    itemStyle={{ color: '#6366f1', fontSize: '11px' }}
                  />
                  <Bar dataKey="avg_efficiency" radius={[4, 4, 0, 0]}>
                    {topEfficiency.map((entry, i) => (
                      <Cell key={`ef-${i}`} fill={severityColor(-entry.avg_efficiency, -maxEff, -minEff)} />
                    ))}
                    <LabelList
                      dataKey="avg_efficiency"
                      content={(props: any) => (
                        <BarTopLabel
                          {...props}
                          formatter={(v: number) => `${Number(v).toFixed(1)}`}
                        />
                      )}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* ── 5 · Detección de consumo anormal ──────────────────────────── */}
      <div
        className={`${ChartCardClass} p-6 sm:p-8`}
        data-report-title="Detección de consumo anormal / superior al promedio"
        data-report-data={JSON.stringify(abnormalConsumption)}
        data-report-columns={JSON.stringify(abnormalCols)}
      >
        <CardHeader
          icon={<AlertOctagon className="h-4 w-4" />}
          iconBg="bg-[var(--danger-subtle)]"
          iconColor="text-[var(--danger)]"
          title="Detección de consumo anormal / superior al promedio"
          description="Vehículos con rendimiento inferior en más de un 15% respecto a los parámetros estándar de su categoría"
        />

        {abnormalConsumption.length === 0 ? (
          <div className="flex items-center gap-3 p-5 rounded-xl bg-[var(--success-subtle)] border border-emerald-500/20 text-xs text-[var(--success)]">
            <Info className="h-4 w-4 shrink-0" />
            <span>Todos los vehículos evaluados operan dentro de los rangos de eficiencia normales de su tipo.</span>
          </div>
        ) : (() => {
          const top10 = [...abnormalConsumption]
            .sort((a, b) => a.deviation - b.deviation)
            .slice(0, 10);
          const chartH = Math.max(320, top10.length * 52);

          return (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-6">
                Top 10 vehículos con mayor desviación respecto al límite estándar
              </p>
              <div className="w-full" style={{ height: chartH }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={top10.map((v) => ({
                      label: `${v.plate} — ${v.name}`,
                      desviacion: v.deviation,
                      type: v.type,
                      efficiency: v.avg_efficiency,
                      baseline: v.baseline,
                    }))}
                    layout="vertical"
                    margin={MARGIN_BAR_H}
                    barCategoryGap="22%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} horizontal={false} />
                    <XAxis
                      type="number"
                      {...axisProps}
                      tickFormatter={(v) => `${v}%`}
                      domain={['dataMin - 5', 0]}
                      height={40}
                      label={axisLabel('Desviación (%)', 0, 'insideBottom', -6)}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      {...axisProps}
                      width={200}
                      tickMargin={8}
                      tick={{ fill: ChartColors.textMuted, fontSize: 9 }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0]?.payload;
                        if (!p) return null;
                        return (
                          <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] rounded-xl p-4 shadow-xl min-w-[240px]">
                            <p className="text-xs font-bold text-[var(--text-primary)] mb-3 truncate">{p.label}</p>
                            <div className="space-y-2">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[var(--text-muted)]">Tipo:</span>
                                <span className="font-semibold text-[var(--text-primary)] capitalize">{p.type?.toLowerCase()}</span>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[var(--text-muted)]">Eficiencia Real:</span>
                                <span className="font-bold text-[var(--danger)] font-mono">{p.efficiency} km/L</span>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[var(--text-muted)]">Límite Estándar:</span>
                                <span className="font-semibold text-[var(--text-secondary)] font-mono">{p.baseline} km/L</span>
                              </div>
                              <div className="flex justify-between text-[11px] pt-2 mt-1 border-t border-[var(--border-subtle)]">
                                <span className="text-[var(--text-muted)]">Desviación:</span>
                                <span className="font-black text-[var(--danger)] font-mono">{p.desviacion}%</span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine x={0} stroke={ChartColors.textMuted} strokeDasharray="4 3" strokeWidth={1.5} />
                    <Bar dataKey="desviacion" name="Desviación" radius={[0, 4, 4, 0]}>
                      {top10.map((entry, i) => (
                        <Cell key={`abn-${i}`} fill={severityColor(entry.deviation, -80, -15)} />
                      ))}
                      <LabelList
                        dataKey="desviacion"
                        content={(props: any) => (
                          <HBarEndLabel
                            {...props}
                            formatter={(v: number) => `${Number(v).toFixed(1)}%`}
                          />
                        )}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default FuelAnalysis;
