import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { fetchPCA } from '../../api/analytics';
import type { PCAResponse } from '../../api/analytics';
import { ChartColors, chartHeights } from './ChartStyles';
import { Compass, RefreshCw, BarChart2, Zap } from 'lucide-react';

const VehiclePCAChart: React.FC = () => {
  const [data, setData] = useState<PCAResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadPCAData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPCA();
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al calcular PCA');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPCAData();
  }, []);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3 py-2 rounded-lg text-xs shadow-xl backdrop-blur-md">
          <p className="font-bold text-[var(--success)]">{point.label}</p>
          <p className="text-[var(--text-muted)] text-[10px] font-mono mb-1">Placas: {point.plate}</p>
          <p className="text-[var(--text-secondary)]">PC1: {point.x.toFixed(3)}</p>
          <p className="text-[var(--text-secondary)]">PC2: {point.y.toFixed(3)}</p>
          <div className="border-t border-[var(--border-subtle)] my-1 pt-1">
            <p className="text-[var(--text-muted)]">Capacidad: {point.capacityKg.toLocaleString()} kg</p>
            <p className="text-[var(--text-muted)]">Odómetro: {point.odometerKm.toLocaleString()} km</p>
            <p className="text-[var(--text-muted)]">Eficiencia: {point.fuelEfficiency.toFixed(1)} km/L</p>
            <p className="text-[var(--text-muted)]">Antigüedad: {point.ageYears} años</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--success)]" />
            Análisis de Componentes Principales (PCA)
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Reducción dimensional de 4 variables de flota (capacidad, odómetro, eficiencia, edad) a 2 dimensiones.
          </p>
        </div>
        <button
          onClick={loadPCAData}
          className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-base)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && !data && (
        <div className="h-80 flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border-base)] border-t-[var(--success)]"></div>
        </div>
      )}

      {error && (
        <div className="h-80 flex flex-col items-center justify-center text-center">
          <p className="text-sm font-medium text-[var(--danger)] mb-3">{error}</p>
          <button
            onClick={loadPCAData}
            className="px-4 py-2 text-xs font-semibold bg-[var(--danger-subtle)] text-[var(--danger)] border border-rose-500/30 rounded-lg transition-all"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Main Scatter biplot */}
          <div className="lg:col-span-2 h-80 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 35 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
                
                <XAxis
                  type="number"
                  dataKey="x"
                  name="PC1"
                  stroke={ChartColors.textMuted}
                  fontSize={10}
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tickFormatter={(v: number) => v.toFixed(1)}
                  label={{
                    value: 'Componente Principal 1 (PC1)',
                    position: 'insideBottom',
                    offset: -10,
                    fill: ChartColors.textMuted,
                    style: { fontSize: '9px', fontWeight: '600' }
                  }}
                />
                
                <YAxis
                  type="number"
                  dataKey="y"
                  name="PC2"
                  stroke={ChartColors.textMuted}
                  fontSize={10}
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tickFormatter={(v: number) => v.toFixed(1)}
                  label={{
                    value: 'Componente Principal 2 (PC2)',
                    angle: -90,
                    position: 'insideLeft',
                    offset: -5,
                    fill: ChartColors.textMuted,
                    style: { textAnchor: 'middle', fontSize: '9px', fontWeight: '600' }
                  }}
                />

                <ReferenceLine x={0} stroke="var(--border-base)" strokeWidth={1} />
                <ReferenceLine y={0} stroke="var(--border-base)" strokeWidth={1} />
                
                <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: 'var(--border-base)' }} />

                <Scatter name="Vehículos" data={data.points}>
                  {data.points.map((point, index) => {
                    const eff = point.fuelEfficiency || 5.0;
                    const fill = eff < 4.5 ? '#f43f5e' : eff < 5.5 ? '#f59e0b' : '#10b981';
                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={fill}
                        className="cursor-pointer transition-all duration-300 hover:scale-130"
                        r={7}
                      />
                    );
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            {/* Visual semantic legend */}
            <div className="flex justify-center gap-4 mt-3 text-[9px] font-semibold text-[var(--text-muted)] bg-[var(--bg-elevated)] py-1.5 rounded-lg border border-[var(--border-subtle)]">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#10b981]"></span>Eficiente (≥5.5 km/L)</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#f59e0b]"></span>Regular (4.5 - 5.5 km/L)</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#f43f5e]"></span>Inadecuado (&lt;4.5 km/L)</span>
            </div>
          </div>

          {/* Side stats: Variance & Loading vectors */}
          <div className="flex flex-col justify-between gap-4">
            {/* Variance Explained */}
            <div className="bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
              <h4 className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1.5 mb-3 uppercase tracking-wider">
                <BarChart2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                Varianza Explicada
              </h4>
              <div className="space-y-3">
                {data.explained_variance.map((variance, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-[10px] font-medium text-[var(--text-muted)] mb-1">
                      <span>Componente {idx + 1} (PC{idx + 1})</span>
                      <span className="text-[var(--text-primary)] font-mono">{(variance * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-[var(--bg-page)] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[var(--accent)] h-1.5 rounded-full"
                        style={{ width: `${variance * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
                <div className="text-[10px] text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-2 font-mono">
                  Varianza Total: {(data.explained_variance.reduce((a, b) => a + b, 0) * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Loadings Vectors */}
            <div className="bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
              <h4 className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1.5 mb-3 uppercase tracking-wider">
                <Zap className="h-3.5 w-3.5 text-[var(--success)]" />
                Pesos de Características
              </h4>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                <div className="grid grid-cols-3 text-[10px] font-bold text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-1 mb-1 font-mono">
                  <span>Variable</span>
                  <span className="text-right">PC1</span>
                  <span className="text-right">PC2</span>
                </div>
                {Object.entries(data.loadings).map(([feature, val]) => (
                  <div key={feature} className="grid grid-cols-3 text-[10px] text-[var(--text-secondary)] font-mono py-0.5 hover:bg-[var(--bg-overlay)] rounded">
                    <span className="font-sans text-[var(--text-muted)] truncate" title={feature}>
                      {feature === 'capacityKg' ? 'Capacidad' :
                       feature === 'odometerKm' ? 'Odómetro' :
                       feature === 'fuelEfficiency' ? 'Eficiencia' :
                       feature === 'ageYears' ? 'Edad' : feature}
                    </span>
                    <span className={`text-right ${val.pc1 >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                      {val.pc1 >= 0 ? '+' : ''}{val.pc1.toFixed(2)}
                    </span>
                    <span className={`text-right ${val.pc2 >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                      {val.pc2 >= 0 ? '+' : ''}{val.pc2.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehiclePCAChart;
