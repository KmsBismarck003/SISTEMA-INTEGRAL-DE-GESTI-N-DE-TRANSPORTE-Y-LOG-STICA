import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { predictDelay, trainModel } from '../../api/analytics';
import { Brain, Play, RefreshCw, Clock, AlertTriangle, CheckCircle, Zap, TrendingUp, Info } from 'lucide-react';

interface RouteItem {
  id: string;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estimatedDurationMin: number;
}

const RouteDelayPredictor: React.FC = () => {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('08:00');
  const [estDuration, setEstDuration] = useState<number>(180);

  const [prediction, setPrediction] = useState<number | null>(null);
  const [predicting, setPredicting] = useState<boolean>(false);
  const [predictError, setPredictError] = useState<string | null>(null);
  const [training, setTraining] = useState<boolean>(false);
  const [trainStatus, setTrainStatus] = useState<string | null>(null);

  useEffect(() => {
    api.get<RouteItem[]>('/routes').then(res => {
      setRoutes(res.data);
      if (res.data.length > 0) {
        setSelectedRouteId(res.data[0].id);
        setEstDuration(res.data[0].estimatedDurationMin);
      }
    }).catch(console.error);
  }, []);

  const handleRouteSelection = (routeId: string) => {
    setSelectedRouteId(routeId);
    const r = routes.find(r => r.id === routeId);
    if (r) setEstDuration(r.estimatedDurationMin);
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRouteId) return;
    setPredicting(true);
    setPredictError(null);
    setPrediction(null);
    try {
      const res = await predictDelay(selectedRouteId, scheduledTime, estDuration);
      setPrediction(res.predictedDelayMin);
    } catch (err: any) {
      setPredictError(err.response?.data?.detail || 'Error al calcular la predicción.');
    } finally {
      setPredicting(false);
    }
  };

  const handleTrainModel = async () => {
    setTraining(true);
    setTrainStatus(null);
    try {
      const res = await trainModel();
      setTrainStatus(res.success ? `✓ ${res.message}` : `○ ${res.message}`);
    } catch {
      setTrainStatus('Error al conectar con el servidor de entrenamiento.');
    } finally {
      setTraining(false);
    }
  };

  const getRisk = (delay: number) => {
    if (delay <= 15) return {
      label: '✅ Entrega a tiempo',
      sublabel: 'El pedido llegará sin retrasos importantes.',
      tip: 'No se requiere ninguna acción. La ruta opera con normalidad.',
      color: 'text-[var(--success)]',
      bg: 'bg-[var(--success-subtle)]',
      border: 'border-emerald-500/30',
      gauge: '#10b981',
    };
    if (delay <= 40) return {
      label: '⚠️ Posible retraso moderado',
      sublabel: 'El pedido podría llegar con algo de demora.',
      tip: 'Recomendable notificar al cliente con anticipación y monitorear la unidad.',
      color: 'text-[var(--warning)]',
      bg: 'bg-[var(--warning-subtle)]',
      border: 'border-amber-500/30',
      gauge: '#f59e0b',
    };
    return {
      label: '🔴 Retraso severo esperado',
      sublabel: 'El pedido llegará con mucho retraso.',
      tip: 'Considere reprogramar la salida o asignar otra unidad. Alto riesgo por tráfico pico.',
      color: 'text-[var(--danger)]',
      bg: 'bg-[var(--danger-subtle)]',
      border: 'border-rose-500/30',
      gauge: '#ef4444',
    };
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--accent-subtle)]">
              <Brain className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">¿Llegará el pedido a tiempo?</h3>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] ml-10">
            Selecciona una ruta y hora de salida. El sistema predice si habrá retraso basándose en historial real de entregas.
          </p>
        </div>
        <button
          onClick={handleTrainModel}
          disabled={training}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${training ? 'animate-spin' : ''}`} />
          {training ? 'Actualizando IA...' : 'Actualizar IA'}
        </button>
      </div>

      {trainStatus && (
        <div className="p-3 rounded-lg text-[11px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] flex items-center gap-2">
          {trainStatus.includes('Error') ? <AlertTriangle className="h-3.5 w-3.5 text-[var(--danger)] shrink-0" /> : <CheckCircle className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />}
          <span>{trainStatus}</span>
        </div>
      )}

      {/* How it works banner */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <Info className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" />
        <div className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--text-primary)]">¿Cómo funciona? </span>
          El sistema analiza miles de entregas pasadas en la misma ruta y horario, detecta patrones de tráfico y calcula cuántos minutos de retraso son probables. Igual que un GPS que "aprende" los atascos de tu ciudad.
        </div>
      </div>

      {/* Form + Result */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Form */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-5 flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
            Configura la consulta
          </h4>
          <form onSubmit={handlePredict} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                ¿Qué ruta va a salir?
              </label>
              <select
                value={selectedRouteId}
                onChange={(e) => handleRouteSelection(e.target.value)}
                className="w-full px-3 py-2.5 bg-[var(--bg-input)] border border-[var(--border-base)] rounded-xl text-[var(--text-primary)] text-xs font-medium focus:outline-none focus:border-[var(--accent)] transition-all"
              >
                {routes.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} — {r.distanceKm} km
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  ¿A qué hora sale?
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[var(--bg-input)] border border-[var(--border-base)] rounded-xl text-[var(--text-primary)] text-xs font-medium focus:outline-none focus:border-[var(--accent)] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  Duración estimada (min)
                </label>
                <input
                  type="number"
                  value={estDuration}
                  onChange={(e) => setEstDuration(Number(e.target.value))}
                  min={10} max={1440}
                  className="w-full px-3 py-2.5 bg-[var(--bg-input)] border border-[var(--border-base)] rounded-xl text-[var(--text-primary)] text-xs font-medium focus:outline-none focus:border-[var(--accent)] transition-all font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={predicting || !selectedRouteId}
              className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {predicting ? <><RefreshCw className="h-4 w-4 animate-spin" />Analizando...</> : <><Play className="h-4 w-4 fill-current" />Ver predicción</>}
            </button>

            {predictError && <p className="text-xs text-[var(--danger)] text-center font-medium">{predictError}</p>}
          </form>
        </div>

        {/* Result */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 flex flex-col items-center justify-center min-h-[240px]">
          {prediction === null ? (
            <div className="text-center text-[var(--text-muted)] flex flex-col items-center gap-3">
              <Clock className="h-12 w-12 opacity-20" />
              <p className="text-xs font-semibold">Selecciona ruta y hora, luego presiona "Ver predicción"</p>
              <p className="text-[10px] opacity-60">El resultado aparecerá aquí en segundos.</p>
            </div>
          ) : (() => {
            const risk = getRisk(prediction);
            return (
              <div className={`w-full rounded-xl p-5 border ${risk.bg} ${risk.border} animate-fadeIn flex flex-col items-center gap-4 text-center`}>
                {/* Big number */}
                <div>
                  <div className="text-5xl font-black font-mono" style={{ color: risk.gauge }}>
                    +{prediction.toFixed(0)}
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-muted)] mt-1 uppercase tracking-widest">minutos de retraso estimado</div>
                </div>
                {/* Verdict */}
                <div>
                  <p className={`text-sm font-extrabold ${risk.color}`}>{risk.label}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{risk.sublabel}</p>
                </div>
                {/* Action tip */}
                <div className="w-full p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-left">
                  <div className="flex items-start gap-2">
                    <TrendingUp className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                    <p className="text-[10px] text-[var(--text-muted)] leading-relaxed"><span className="font-semibold text-[var(--text-secondary)]">Acción recomendada: </span>{risk.tip}</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default RouteDelayPredictor;
