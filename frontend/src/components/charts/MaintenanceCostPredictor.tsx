import React, { useState, useEffect } from 'react';
import { fetchMaintenancePrediction } from '../../api/analytics';
import type { MaintenancePredictionResponse } from '../../api/analytics';
import { Calculator, Play, RefreshCw, Wrench, ShieldAlert, CheckCircle2, Info, TrendingUp } from 'lucide-react';

const MaintenanceCostPredictor: React.FC = () => {
  const [data, setData] = useState<MaintenancePredictionResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [simOdometer, setSimOdometer] = useState<number>(85000);
  const [simAge, setSimAge] = useState<number>(4);
  const [simulatedCost, setSimulatedCost] = useState<number | null>(null);
  const [simulating, setSimulating] = useState<boolean>(false);

  const loadModel = async (odometer?: number, age?: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMaintenancePrediction(odometer, age);
      setData(res);
      if (odometer !== undefined && age !== undefined) setSimulatedCost(res.single_prediction);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error al obtener predicción de mantenimiento');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadModel(); }, []);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    try {
      const res = await fetchMaintenancePrediction(simOdometer, simAge);
      setSimulatedCost(res.single_prediction);
      if (data) setData({ ...data, single_prediction: res.single_prediction });
    } catch (err: any) {
      console.error(err);
    } finally {
      setSimulating(false);
    }
  };

  const getBudgetRisk = (cost: number) => {
    if (cost < 5000) return { label: '✅ Gasto bajo', color: 'text-[var(--success)]', bg: 'bg-[var(--success-subtle)]', border: 'border-emerald-500/30', tip: 'Este vehículo está en buenas condiciones. Mantenimiento preventivo normal.' };
    if (cost < 15000) return { label: '⚠️ Gasto moderado', color: 'text-[var(--warning)]', bg: 'bg-[var(--warning-subtle)]', border: 'border-amber-500/30', tip: 'Presupuesta el mantenimiento con anticipación. Programar revisión pronto.' };
    return { label: '🔴 Gasto elevado', color: 'text-[var(--danger)]', bg: 'bg-[var(--danger-subtle)]', border: 'border-rose-500/30', tip: 'Costo alto proyectado. Evalúa si es más rentable renovar la unidad.' };
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--accent-subtle)]">
              <Calculator className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">¿Cuánto costará el mantenimiento?</h3>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] ml-10">
            Ingresa el kilometraje y antigüedad de un vehículo. El sistema estima cuánto gastarás en taller basándose en el historial real.
          </p>
        </div>
        <button
          onClick={() => loadModel()}
          className="flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading && !simulating ? 'animate-spin' : ''}`} />
          Recargar
        </button>
      </div>

      {/* How it works */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <Info className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" />
        <div className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          <span className="font-semibold text-[var(--text-primary)]">¿Cómo funciona? </span>
          El sistema aprendió de los registros de taller de toda la flota. Detectó que a mayor kilometraje y más años de uso, el costo sube. Ahora puede estimar el costo para cualquier vehículo que ingreses.
        </div>
      </div>

      {/* Loading */}
      {loading && !data && (
        <div className="h-64 flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border-base)] border-t-[var(--accent)]" />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="h-64 flex flex-col items-center justify-center text-center gap-3">
          <p className="text-sm font-semibold text-[var(--danger)]">{error}</p>
          <button onClick={() => loadModel()} className="px-4 py-2 text-xs font-semibold bg-[var(--accent-subtle)] text-[var(--accent)] border border-indigo-500/30 rounded-lg">Reintentar</button>
        </div>
      )}

      {/* Not trained */}
      {!loading && data && data.model_trained === false && (
        <div className="bg-[var(--warning-subtle)] border border-amber-500/30 rounded-xl p-6 text-center">
          <ShieldAlert className="h-8 w-8 text-[var(--warning)] mx-auto mb-3" />
          <h4 className="text-sm font-bold text-[var(--warning)]">Aún no hay suficiente historial para predecir</h4>
          <p className="text-xs text-[var(--text-muted)] mt-2 max-w-md mx-auto">
            El sistema necesita más registros de taller reales para aprender. Actualmente hay <strong>{data.dataset_size}</strong> registros.
            Se activará automáticamente cuando el historial crezca.
          </p>
        </div>
      )}

      {/* Trained */}
      {!loading && data && data.model_trained === true && (
        <>
          {/* Model accuracy cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Precisión del modelo</span>
              <span className="text-2xl font-black text-[var(--accent)] mt-1 block font-mono">{(data.r2_score * 100).toFixed(1)}%</span>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">De los costos reales son explicados por este modelo</p>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Margen de error promedio</span>
              <span className="text-2xl font-black text-[var(--text-primary)] mt-1 block font-mono">
                ±${(data.mae ?? 0).toLocaleString('es-MX', { maximumFractionDigits: 0 })}
              </span>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">La estimación puede variar este monto en promedio</p>
            </div>
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Registros de aprendizaje</span>
              <span className="text-2xl font-black text-[var(--text-primary)] mt-1 block font-mono">{data.dataset_size}</span>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">Servicios de taller reales usados para entrenar</p>
            </div>
          </div>

          {/* Simulator + Result */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Form */}
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-5 flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-[var(--accent)]" />
                Ingresa los datos del vehículo
              </h4>
              <form onSubmit={handleSimulate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                    Kilometraje actual del vehículo
                  </label>
                  <input
                    type="number"
                    value={simOdometer}
                    onChange={(e) => setSimOdometer(Number(e.target.value))}
                    min={0} max={1000000}
                    placeholder="Ej: 85000"
                    className="w-full px-3 py-2.5 bg-[var(--bg-input)] border border-[var(--border-base)] rounded-xl text-[var(--text-primary)] text-xs font-medium focus:outline-none focus:border-[var(--accent)] transition-all font-mono"
                  />
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">Kilómetros que aparecen en el odómetro</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
                    Antigüedad del vehículo (años)
                  </label>
                  <input
                    type="number"
                    value={simAge}
                    onChange={(e) => setSimAge(Number(e.target.value))}
                    min={0} max={30}
                    placeholder="Ej: 4"
                    className="w-full px-3 py-2.5 bg-[var(--bg-input)] border border-[var(--border-base)] rounded-xl text-[var(--text-primary)] text-xs font-medium focus:outline-none focus:border-[var(--accent)] transition-all font-mono"
                  />
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">Desde el año de fabricación hasta hoy</p>
                </div>
                <button
                  type="submit"
                  disabled={simulating}
                  className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {simulating ? <><RefreshCw className="h-3.5 w-3.5 animate-spin" />Calculando...</> : <><Play className="h-3.5 w-3.5 fill-current" />Calcular costo estimado</>}
                </button>
              </form>
            </div>

            {/* Result */}
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 flex flex-col items-center justify-center min-h-[240px]">
              {simulatedCost === null ? (
                <div className="text-center text-[var(--text-muted)] flex flex-col items-center gap-3">
                  <Calculator className="h-12 w-12 opacity-20" />
                  <p className="text-xs font-semibold">Ingresa los datos del vehículo para ver la estimación</p>
                  <p className="text-[10px] opacity-60">El resultado aparecerá aquí.</p>
                </div>
              ) : (() => {
                const risk = getBudgetRisk(simulatedCost);
                return (
                  <div className={`w-full rounded-xl p-5 border ${risk.bg} ${risk.border} animate-fadeIn flex flex-col items-center gap-4 text-center`}>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1">Costo estimado de mantenimiento</div>
                      <div className="text-4xl font-black font-mono text-[var(--text-primary)]">
                        ${simulatedCost.toLocaleString('es-MX', { maximumFractionDigits: 0 })}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">MXN</div>
                    </div>
                    <div>
                      <p className={`text-sm font-extrabold ${risk.color}`}>{risk.label}</p>
                    </div>
                    <div className="w-full p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-left">
                      <div className="flex items-start gap-2">
                        <TrendingUp className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                        <p className="text-[10px] text-[var(--text-muted)] leading-relaxed">
                          <span className="font-semibold text-[var(--text-secondary)]">Acción: </span>{risk.tip}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Audit table */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-5">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Auditoría: Real vs Proyectado por vehículo
              </h4>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mb-4">
              Compara cuánto gastó realmente cada vehículo frente a lo que el modelo proyectaba. Desviaciones positivas indican gasto mayor al esperado.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] uppercase font-bold">
                    <th className="pb-3 pl-2">Unidad</th>
                    <th className="pb-3 text-right">Km / Años</th>
                    <th className="pb-3 text-right">Gasto Real</th>
                    <th className="pb-3 text-right">Proyectado</th>
                    <th className="pb-3 text-right">Diferencia</th>
                    <th className="pb-3 pl-4">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[10px]">
                  {data.predictions.map((v) => {
                    const over = v.actualCost > v.predictedCost;
                    return (
                      <tr key={v.id} className="hover:bg-[var(--bg-elevated)] transition-all">
                        <td className="py-3.5 pl-2 font-bold text-[var(--text-primary)]">
                          {v.label}
                          <span className="block font-mono text-[9px] text-[var(--text-muted)] mt-0.5">{v.plate}</span>
                        </td>
                        <td className="py-3.5 text-right font-mono text-[var(--text-muted)]">
                          {v.odometerKm.toLocaleString()} km
                          <span className="block text-[9px] mt-0.5">{v.ageYears} años</span>
                        </td>
                        <td className="py-3.5 text-right font-bold text-[var(--text-primary)]">
                          ${v.actualCost.toLocaleString('es-MX', { minimumFractionDigits: 0 })}
                        </td>
                        <td className="py-3.5 text-right font-bold text-[var(--text-secondary)]">
                          ${v.predictedCost.toLocaleString('es-MX', { minimumFractionDigits: 0 })}
                        </td>
                        <td className="py-3.5 text-right font-bold">
                          <span className={over ? 'text-[var(--danger)]' : 'text-[var(--success)]'}>
                            {v.deviation > 0 ? `+${v.deviation}` : v.deviation}%
                          </span>
                        </td>
                        <td className="py-3.5 pl-4">
                          {over ? (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[var(--danger-subtle)] border border-rose-500/20 text-[9px] font-bold text-[var(--danger)] uppercase">
                              <ShieldAlert className="h-3 w-3" />Sobre presupuesto
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[var(--success-subtle)] border border-emerald-500/20 text-[9px] font-bold text-[var(--success)] uppercase">
                              <CheckCircle2 className="h-3 w-3" />Dentro del rango
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MaintenanceCostPredictor;
