import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine
} from 'recharts';
import { fetchFuelDiagnostics } from '../../api/analytics';
import type { FuelDiagnosticsResponse, FuelDiagnosticVehicle } from '../../api/analytics';
import { ChartColors, chartHeights } from './ChartStyles';
import { AlertTriangle, ShieldCheck, Fuel, Activity, RefreshCw, Wrench } from 'lucide-react';

const VehicleFuelDiagnostics: React.FC = () => {
  const [data, setData] = useState<FuelDiagnosticsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFuelDiagnostics();
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al obtener diagnóstico de combustible');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDiagnostics();
  }, []);


  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const v = payload[0].payload as FuelDiagnosticVehicle;
      const riskColor = v.riskLevel === 'CRITICO' ? 'text-[var(--danger)]' : v.riskLevel === 'MEDIO' ? 'text-[var(--warning)]' : v.riskLevel === 'SIN_DATOS' ? 'text-[var(--text-muted)]' : 'text-[var(--success)]';
      return (
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3.5 py-3 rounded-xl text-[10px] shadow-2xl backdrop-blur-md space-y-1.5 max-w-xs">
          <p className="font-bold text-[var(--text-primary)] text-xs">{v.label} ({v.plate})</p>
          <p className="text-[var(--text-muted)] font-mono text-[9px]">Tipo: {v.type}</p>
          <p className="text-[var(--text-secondary)]">
            Riesgo Técnico: <span className={`font-bold ${riskColor}`}>{v.riskScore === null ? 'Sin datos' : `${v.riskScore}%`}</span>
          </p>
          <p className="text-[var(--text-secondary)]">
            Consumo Real: <span className="font-bold text-[var(--text-primary)]">{v.fuelEfficiency === null ? 'Sin registro' : `${v.fuelEfficiency} km/L`}</span>
          </p>
          <p className="text-[var(--text-secondary)]">
            Promedio Clase: <span className="font-bold text-[var(--text-muted)]">{v.groupAvgEfficiency === null ? '—' : `${v.groupAvgEfficiency} km/L`}</span>
          </p>
          <p className="text-[var(--text-secondary)]">
            Desviación: <span className={`font-bold ${v.deviation === null ? 'text-[var(--text-muted)]' : v.deviation < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>{v.deviation === null ? '—' : `${v.deviation}%`}</span>
          </p>
          <div className="pt-1.5 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] italic leading-snug">
            {v.suggestedAction}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 sm:space-y-8">
      {/* 1. Header and Refresh button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Fuel className="h-4 w-4 text-[var(--warning)]" />
            Algoritmo de Diagnóstico de Salud y Consumo
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Detección de anomalías mecánicas comparando el rendimiento real (km/L) contra su grupo de flota y gasto acumulado de taller.
          </p>
        </div>

        <button
          onClick={loadDiagnostics}
          className="flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Recargar Diagnóstico
        </button>
      </div>

      {loading && !data && (
        <div className="h-80 flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border-base)] border-t-[var(--accent)]"></div>
        </div>
      )}

      {error && (
        <div className="h-80 flex flex-col items-center justify-center text-center">
          <p className="text-sm font-semibold text-[var(--danger)] mb-3">{error}</p>
          <button
            onClick={loadDiagnostics}
            className="px-4 py-2 text-xs font-semibold bg-[var(--danger-subtle)] text-[var(--danger)] border border-rose-500/30 rounded-lg transition-all"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && data && (
        <>
          {/* 2. Stat Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Eficiencia Media</span>
                <span className="text-lg sm:text-xl font-black text-[var(--text-primary)] mt-1 block font-mono">
                  {data.stats.avg_efficiency.toFixed(2)} <span className="text-[10px] text-[var(--text-muted)] font-sans">km/L</span>
                </span>
                <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Promedio global de la flota</p>
              </div>
              <div className="p-2 bg-[var(--accent-subtle)] rounded-lg border border-indigo-500/20 text-[var(--accent)] shrink-0">
                <Activity className="h-4 w-4" />
              </div>
            </div>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Consumo Excesivo</span>
                <span className="text-lg sm:text-xl font-black text-[var(--warning)] mt-1 block font-mono">
                  {data.stats.anomalous_count} <span className="text-[10px] text-[var(--text-muted)] font-sans">unidades</span>
                </span>
                <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Eficiencia &gt;15% menor a la media</p>
              </div>
              <div className="p-2 bg-[var(--warning-subtle)] rounded-lg border border-amber-500/20 text-[var(--warning)] shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Riesgo Crítico</span>
                <span className="text-lg sm:text-xl font-black text-[var(--danger)] mt-1 block font-mono">
                  {data.stats.critical_count} <span className="text-[10px] text-[var(--text-muted)] font-sans">unidades</span>
                </span>
                <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Requieren inspección correctiva</p>
              </div>
              <div className="p-2 bg-[var(--danger-subtle)] rounded-lg border border-rose-500/20 text-[var(--danger)] shrink-0">
                <Wrench className="h-4 w-4" />
              </div>
            </div>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Flota Saludable</span>
                <span className="text-lg sm:text-xl font-black text-[var(--success)] mt-1 block font-mono">
                  {data.stats.total_vehicles - data.stats.critical_count - data.stats.warning_count - data.stats.without_data} / {data.stats.total_vehicles}
                </span>
                <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Sin alertas críticas detectadas</p>
              </div>
              <div className="p-2 bg-[var(--success-subtle)] rounded-lg border border-emerald-500/20 text-[var(--success)] shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Sin Datos</span>
                <span className="text-lg sm:text-xl font-black text-[var(--text-secondary)] mt-1 block font-mono">
                  {data.stats.without_data} <span className="text-[10px] text-[var(--text-muted)] font-sans">unidades</span>
                </span>
                <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Sin registros de combustible evaluables</p>
              </div>
              <div className="p-2 bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
                <Activity className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* 3. Diagnostic Risk Bar Chart */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-sm)]">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-4 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-[var(--warning)]" />
              Ranking de Riesgo Técnico y Desgaste
            </h4>
            <div className={`${chartHeights.default} w-full`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.vehicles.slice(0, 10)} margin={{ top: 12, right: 20, left: 45, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                  <XAxis
                    dataKey="plate"
                    stroke={ChartColors.textMuted}
                    fontSize={9}
                    label={{
                      value: 'Vehículo (Placa)',
                      position: 'insideBottom',
                      offset: -10,
                      fill: ChartColors.textMuted,
                      style: { fontSize: '9px', fontWeight: '600' }
                    }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke={ChartColors.textMuted}
                    fontSize={9}
                    width={45}
                    label={{
                      value: 'Score de Riesgo (%)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: -5,
                      fill: ChartColors.textMuted,
                      style: { textAnchor: 'middle', fontSize: '9px', fontWeight: '600' }
                    }}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                  <ReferenceLine y={45} stroke="var(--warning)" strokeOpacity={0.4} strokeDasharray="3 3" />
                  <ReferenceLine y={70} stroke="var(--danger)" strokeOpacity={0.4} strokeDasharray="3 3" />
                  <Bar dataKey="riskScore" radius={[4, 4, 0, 0]}>
                    {data.vehicles.slice(0, 10).map((entry, index) => {
                      let color = ChartColors.clusters[2]; // emerald/green
                      if (entry.riskLevel === 'CRITICO') color = ChartColors.centroid; // rose/red
                      else if (entry.riskLevel === 'MEDIO') color = ChartColors.warning; // amber/orange
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-4 mt-3 justify-center text-[10px] text-[var(--text-muted)] font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--danger)]"></span> Riesgo Crítico (&gt;=70)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]"></span> Riesgo Medio (45-69)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--success)]"></span> Riesgo Bajo (&lt;45)
              </span>
            </div>
          </div>

          {/* 4. Detailed Technical Audit Table */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-sm)]">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-4">
              Matriz de Auditoría y Diagnóstico de Flota
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] uppercase font-bold">
                    <th className="pb-3 pl-2">Vehículo</th>
                    <th className="pb-3">Tipo</th>
                    <th className="pb-3 text-right">Odómetro</th>
                    <th className="pb-3 text-right">Eficiencia (km/L)</th>
                    <th className="pb-3 text-right">Desviación</th>
                    <th className="pb-3 text-center">Score de Riesgo</th>
                    <th className="pb-3 pl-4">Acción Recomendada por Sistema</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[10px]">
                  {data.vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-[var(--bg-elevated)] transition-all">
                      <td className="py-3.5 pl-2 font-bold text-[var(--text-primary)]">
                        {v.label}
                        <span className="block font-mono text-[9px] text-[var(--text-muted)] mt-0.5">{v.plate}</span>
                      </td>
                      <td className="py-3.5 text-[var(--text-muted)] font-medium">{v.type}</td>
                      <td className="py-3.5 text-right font-mono text-[var(--text-secondary)]">
                        {v.odometerKm.toLocaleString()} km
                      </td>
                      <td className="py-3.5 text-right font-bold text-[var(--text-primary)]">
                        {v.fuelEfficiency === null ? (
                          <span className="text-[var(--text-muted)] font-normal italic">Sin registro</span>
                        ) : (
                          <>{v.fuelEfficiency} <span className="text-[9px] text-[var(--text-muted)] font-normal">vs {v.groupAvgEfficiency}</span></>
                        )}
                      </td>
                      <td className="py-3.5 text-right font-bold">
                        {v.deviation === null ? (
                          <span className="text-[var(--text-muted)]">—</span>
                        ) : (
                          <span className={v.deviation < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'}>
                            {v.deviation > 0 ? `+${v.deviation}` : v.deviation}%
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[9px] font-bold tracking-wide uppercase">
                          <span className={`h-1.5 w-1.5 rounded-full ${v.riskLevel === 'CRITICO' ? 'bg-[var(--danger)]' : v.riskLevel === 'MEDIO' ? 'bg-[var(--warning)]' : v.riskLevel === 'SIN_DATOS' ? 'bg-[var(--text-muted)]' : 'bg-[var(--success)]'}`}></span>
                          <span className={v.riskLevel === 'CRITICO' ? 'text-[var(--danger)]' : v.riskLevel === 'MEDIO' ? 'text-[var(--warning)]' : v.riskLevel === 'SIN_DATOS' ? 'text-[var(--text-muted)]' : 'text-[var(--success)]'}>
                            {v.riskScore === null ? 'SIN DATOS' : `${v.riskScore}% (${v.riskLevel})`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pl-4 text-[var(--text-secondary)] max-w-[200px] truncate" title={v.suggestedAction}>
                        {v.suggestedAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VehicleFuelDiagnostics;
