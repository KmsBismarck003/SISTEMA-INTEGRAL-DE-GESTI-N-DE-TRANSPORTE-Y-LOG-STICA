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
import { fetchRouteKMeans } from '../../api/analytics';
import type { RouteKMeansResponse } from '../../api/analytics';
import { ChartColors, chartHeights, getClusterColor } from './ChartStyles';
import { MapPinned, RefreshCw } from 'lucide-react';

const RouteKMeansChart: React.FC = () => {
  const [nClusters, setNClusters] = useState<number>(3);
  const [data, setData] = useState<RouteKMeansResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadKMeansData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRouteKMeans(nClusters);
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al calcular clustering de rutas');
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

      if (point.cluster !== undefined && point.name === undefined) {
        return (
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3 py-2 rounded-lg text-xs shadow-xl backdrop-blur-md">
            <p className="font-bold text-[var(--danger)]">Centroide Grupo {point.cluster}</p>
            <p className="text-[var(--text-secondary)]">Distancia Media: {point.distanceKm} km</p>
            <p className="text-[var(--text-secondary)]">Duración Media: {point.estimatedDurationMin} min</p>
            <p className="text-[var(--text-secondary)]">Retraso Medio: {point.avgDelayMin} min</p>
            <p className="text-[var(--text-secondary)]">Viajes: {point.tripsCount}</p>
          </div>
        );
      }

      return (
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-base)] px-3 py-2 rounded-lg text-xs shadow-xl backdrop-blur-md">
          <p className="font-bold text-[var(--accent)]">{point.name}</p>
          <p className="text-[var(--text-secondary)] text-[10px] font-mono">{point.origin} → {point.destination}</p>
          <p className="text-[var(--text-secondary)]">Grupo: {point.cluster}</p>
          <p className="text-[var(--text-secondary)]">Distancia: {point.distanceKm} km</p>
          <p className="text-[var(--text-secondary)]">Retraso medio: {point.avgDelayMin} min</p>
          <p className="text-[var(--text-secondary)]">Viajes: {point.tripsCount}</p>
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
            <MapPinned className="h-4 w-4 text-[var(--accent)]" />
            Clusterización K-Means (Rutas Similares)
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Agrupación de rutas según distancia, duración, retraso promedio y frecuencia de uso.
          </p>
        </div>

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
            className="px-4 py-2 text-xs font-semibold bg-[var(--danger-subtle)] text-[var(--danger)] border border-rose-500/30 rounded-lg transition-all"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && data && data.points.length === 0 && (
        <div className="h-40 flex flex-col items-center justify-center text-center">
          <MapPinned className="h-8 w-8 text-[var(--text-muted)] opacity-30 mb-2" />
          <p className="text-xs font-medium text-[var(--text-muted)]">Sin datos suficientes para clusterizar rutas.</p>
          <p className="text-[10px] text-[var(--text-muted)] opacity-60 mt-1">Se requieren rutas con entregas reales registradas.</p>
        </div>
      )}

      {!loading && data && data.points.length > 0 && (
        <div className={`${chartHeights.default} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 35 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={ChartColors.gridLine} />

              <XAxis
                type="number"
                dataKey="distanceKm"
                name="Distancia"
                unit=" km"
                stroke={ChartColors.textMuted}
                fontSize={10}
                domain={['dataMin - 20', 'dataMax + 20']}
                tickFormatter={(v: number) => Math.round(v).toLocaleString('es-MX')}
                label={{
                  value: 'Distancia (km)',
                  position: 'insideBottom',
                  offset: -10,
                  fill: ChartColors.textMuted,
                  style: { fontSize: '9px', fontWeight: '600' }
                }}
              />

              <YAxis
                type="number"
                dataKey="avgDelayMin"
                name="Retraso promedio"
                unit=" min"
                stroke={ChartColors.textMuted}
                fontSize={10}
                domain={['dataMin - 5', 'dataMax + 5']}
                tickFormatter={(v: number) => v.toFixed(1)}
                label={{
                  value: 'Retraso Promedio (min)',
                  angle: -90,
                  position: 'insideLeft',
                  offset: -5,
                  fill: ChartColors.textMuted,
                  style: { textAnchor: 'middle', fontSize: '9px', fontWeight: '600' }
                }}
              />

              <ZAxis type="number" dataKey="tripsCount" range={[60, 220]} />

              <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.2)' }} />

              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', color: 'var(--text-muted)' }} />

              <Scatter name="Centroides" data={data.centroids} fill={ChartColors.centroid} shape="wye" line={false} />

              <Scatter name="Rutas" data={data.points}>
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

export default RouteKMeansChart;
