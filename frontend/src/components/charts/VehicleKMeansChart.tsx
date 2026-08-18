import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { fetchKMeans } from '../../api/analytics';
import type { KMeansResponse } from '../../api/analytics';
import { ChartColors, chartHeights, getClusterColor } from './ChartStyles';
import { Sliders, RefreshCw } from 'lucide-react';

const VehicleKMeansChart: React.FC = () => {
  const [nClusters, setNClusters] = useState<number>(3);
  const [data, setData] = useState<KMeansResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadKMeansData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchKMeans(nClusters);
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al calcular K-Means');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKMeansData();
  }, [nClusters]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      
      // If centroid
      if (point.cluster !== undefined && point.plate === undefined) {
        return (
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3 py-2 rounded-lg text-xs shadow-xl backdrop-blur-md">
            <p className="font-bold text-[var(--danger)]">Centroide Grupo {point.cluster}</p>
            <p className="text-[var(--text-secondary)]">Capacidad Media: {point.capacityKg.toLocaleString()} kg</p>
            <p className="text-[var(--text-secondary)]">Odómetro Medio: {point.odometerKm.toLocaleString()} km</p>
            <p className="text-[var(--text-secondary)]">Consumo Medio: {point.fuelEfficiency.toFixed(2)} km/L</p>
          </div>
        );
      }

      return (
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3 py-2 rounded-lg text-xs shadow-xl backdrop-blur-md">
          <p className="font-bold text-[var(--accent)]">{point.label}</p>
          <p className="text-[var(--text-secondary)] text-[10px] font-mono">Placas: {point.plate}</p>
          <p className="text-[var(--text-secondary)]">Grupo: {point.cluster}</p>
          <p className="text-[var(--text-secondary)]">Capacidad: {point.capacityKg.toLocaleString()} kg</p>
          <p className="text-[var(--text-secondary)]">Odómetro: {point.odometerKm.toLocaleString()} km</p>
          <p className="text-[var(--text-secondary)]">Eficiencia: {point.fuelEfficiency.toFixed(2)} km/L</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[var(--accent)]" />
            Clusterización K-Means (Perfil de Flota)
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Agrupación inteligente de camiones según su capacidad de carga y kilometraje.
          </p>
        </div>
        
        {/* Cluster Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">Grupos (K):</span>
          <div className="flex bg-[var(--bg-elevated)] p-1 rounded-lg border border-[var(--border-subtle)]">
            {[2, 3, 4, 5].map((k) => (
              <button
                key={k}
                onClick={() => setNClusters(k)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  nClusters === k
                    ? 'bg-[var(--accent)] text-white shadow-md'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <button
            onClick={loadKMeansData}
            className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-base)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"
            title="Recargar"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && !data && (
        <div className="h-80 flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border-base)] border-t-[var(--accent)]"></div>
        </div>
      )}

      {error && (
        <div className="h-80 flex flex-col items-center justify-center text-center">
          <p className="text-sm font-medium text-[var(--danger)] mb-3">{error}</p>
          <button
            onClick={loadKMeansData}
            className="px-4 py-2 text-xs font-semibold bg-[var(--danger-subtle)] hover:bg-[var(--danger-subtle)] text-[var(--danger)] border border-rose-500/30 rounded-lg transition-all"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && data && data.points.length === 0 && (
        <div className="h-40 flex flex-col items-center justify-center text-center">
          <Sliders className="h-8 w-8 text-[var(--text-muted)] opacity-30 mb-2" />
          <p className="text-xs font-medium text-[var(--text-muted)]">Sin datos suficientes para clusterizar la flota.</p>
          <p className="text-[10px] text-[var(--text-muted)] opacity-60 mt-1">Se requieren vehículos con registros reales de combustible.</p>
        </div>
      )}

      {!loading && data && data.points.length > 0 && (
        <div className={`${chartHeights.default} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 35 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />
              
              <XAxis
                type="number"
                dataKey="capacityKg"
                name="Capacidad de Carga"
                unit=" kg"
                stroke={ChartColors.textMuted}
                fontSize={10}
                tickFormatter={(val) => `${(val / 1000).toFixed(0)}t`}
                domain={['dataMin - 2000', 'dataMax + 2000']}
                label={{
                  value: 'Capacidad de Carga (kg)',
                  position: 'insideBottom',
                  offset: -10,
                  fill: ChartColors.textMuted,
                  style: { fontSize: '9px', fontWeight: '600' }
                }}
              />
              
              <YAxis
                type="number"
                dataKey="odometerKm"
                name="Odómetro"
                unit=" km"
                stroke={ChartColors.textMuted}
                fontSize={10}
                tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                domain={[0, 'dataMax + 50000']}
                label={{
                  value: 'Kilometraje (km)',
                  angle: -90,
                  position: 'insideLeft',
                  offset: -5,
                  fill: ChartColors.textMuted,
                  style: { textAnchor: 'middle', fontSize: '9px', fontWeight: '600' }
                }}
              />
              
              <ZAxis type="number" dataKey="fuelEfficiency" range={[60, 200]} />
              
              <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.2)' }} />
              
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', color: 'var(--text-muted)' }} />

              {/* Centroids Scatter */}
              <Scatter
                name="Centroides"
                data={data.centroids}
                fill={ChartColors.centroid}
                shape="wye"
                line={false}
              />

              {/* Vehicles Scatter */}
              <Scatter name="Vehículos" data={data.points}>
                {data.points.map((entry, index) => {
                  const label = data.cluster_labels?.[entry.cluster] || '';
                  const color = getClusterColor(label);
                  return (
                    <Cell
                      key={`cell-${index}`}
                      fill={color}
                      className="cursor-pointer transition-all duration-300 hover:scale-125"
                    />
                  );
                })}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}

      {!loading && data && data.cluster_labels && data.cluster_labels.length > 0 && (
        <div className="flex flex-wrap gap-2.5 mt-4 justify-center">
          {data.cluster_labels.map((label, i) => {
            const color = getClusterColor(label);
            return (
              <span key={i} className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-full">
                <span className="h-2 w-2 rounded-full" style={{ background: color }}></span>
                Grupo {i + 1}: {label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VehicleKMeansChart;
