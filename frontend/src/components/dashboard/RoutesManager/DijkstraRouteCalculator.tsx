import React, { useState, useEffect } from 'react';
import { Card, Button, Alert, Select, LoadingBlock } from '../../ui';
import {
  fetchDijkstraNodes,
  fetchDijkstraVehicles,
  fetchDijkstraOperators,
  calculateDijkstraRoutes,
  acceptDijkstraRecommendation,
  rejectDijkstraRecommendation,
} from '../../../services/dijkstraRouting.service';
import type { 
  DijkstraNode, 
  DijkstraVehicle, 
  DijkstraOperator, 
  DijkstraRecommendation 
} from '../../../services/dijkstraRouting.service';
import { RouteMap } from './RouteMap';
import { Compass, Award, Check, X, Info, RefreshCw } from 'lucide-react';

interface DijkstraRouteCalculatorProps {
  onSuccess: (msg: string) => void;
}

export const DijkstraRouteCalculator: React.FC<DijkstraRouteCalculatorProps> = ({ onSuccess }) => {
  const [nodes, setNodes] = useState<DijkstraNode[]>([]);
  const [vehicles, setVehicles] = useState<DijkstraVehicle[]>([]);
  const [operators, setOperators] = useState<DijkstraOperator[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [criterion, setCriterion] = useState('distancia');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedOperator, setSelectedOperator] = useState('');

  // Calculation states
  const [calculating, setCalculating] = useState(false);
  const [recommendation, setRecommendation] = useState<DijkstraRecommendation | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState<number>(0);
  const [submittingDecision, setSubmittingDecision] = useState(false);

  // Load initial options on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoadingInitial(true);
    setError(null);
    try {
      const [nodesData, vehiclesData, operatorsData] = await Promise.all([
        fetchDijkstraNodes(),
        fetchDijkstraVehicles(),
        fetchDijkstraOperators()
      ]);
      setNodes(nodesData);
      setVehicles(vehiclesData);
      setOperators(operatorsData);
    } catch (err: any) {
      console.error(err);
      setError('Error al cargar la información inicial (nodos, vehículos y operadores).');
    } finally {
      setLoadingInitial(false);
    }
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination) {
      setError('Debe seleccionar origen y destino.');
      return;
    }
    if (origin === destination) {
      setError('El origen y el destino no pueden ser el mismo.');
      return;
    }

    setCalculating(true);
    setError(null);
    setRecommendation(null);
    setSelectedAltIndex(0);

    try {
      const res = await calculateDijkstraRoutes({
        origin,
        destination,
        criterion,
        vehicleId: selectedVehicle || undefined,
        operatorId: selectedOperator || undefined
      });
      setRecommendation(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'No se pudo calcular la ruta entre los puntos seleccionados.');
    } finally {
      setCalculating(false);
    }
  };

  const handleAccept = async () => {
    if (!recommendation) return;
    setSubmittingDecision(true);
    setError(null);
    try {
      await acceptDijkstraRecommendation(recommendation.id, selectedAltIndex);
      onSuccess('Ruta optimizada por Dijkstra seleccionada y guardada exitosamente.');
      setRecommendation(null);
      setOrigin('');
      setDestination('');
      setSelectedVehicle('');
      setSelectedOperator('');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al aceptar la ruta recomendada.');
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleReject = async () => {
    if (!recommendation) return;
    setSubmittingDecision(true);
    setError(null);
    try {
      await rejectDijkstraRecommendation(recommendation.id);
      onSuccess('Se ha descartado el análisis de ruta.');
      setRecommendation(null);
      setOrigin('');
      setDestination('');
      setSelectedVehicle('');
      setSelectedOperator('');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Error al descartar la recomendación.');
    } finally {
      setSubmittingDecision(false);
    }
  };

  const currentAlternative =
    recommendation && recommendation.alternatives && recommendation.alternatives.length > selectedAltIndex
      ? recommendation.alternatives[selectedAltIndex]
      : null;

  if (loadingInitial) {
    return <LoadingBlock />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Parámetros de Ruteo */}
      <div className="lg:col-span-4 space-y-4">
        <Card className="p-5 border border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-1.5 font-sans">
            <Compass className="h-4 w-4 text-indigo-400" />
            Optimización por Dijkstra
          </h3>

          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="space-y-1">
              <Select
                id="dijkstra-origin"
                label="Origen"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                required
                disabled={calculating || submittingDecision}
              >
                <option value="">-- Seleccionar punto de origen --</option>
                {nodes.map((n) => (
                  <option key={`origin-${n.id}`} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Select
                id="dijkstra-destination"
                label="Destino"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
                disabled={calculating || submittingDecision}
              >
                <option value="">-- Seleccionar punto de destino --</option>
                {nodes.map((n) => (
                  <option key={`dest-${n.id}`} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Select
                id="dijkstra-criterion"
                label="Criterio de Optimización"
                value={criterion}
                onChange={(e) => setCriterion(e.target.value)}
                required
                disabled={calculating || submittingDecision}
              >
                <option value="distancia">Optimizar por Distancia (Ruta más Corta)</option>
                <option value="tiempo">Optimizar por Tiempo (Ruta más Rápida)</option>
              </Select>
            </div>

            <div className="border-t border-slate-800 my-2 pt-3 space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Simulación del Viaje (Opcional)
              </h4>

              <div className="space-y-1">
                <Select
                  id="dijkstra-vehicle"
                  label="Vehículo / Unidad"
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                  disabled={calculating || submittingDecision}
                >
                  <option value="">-- Ninguno (Cálculo Estándar) --</option>
                  {vehicles.map((v) => (
                    <option key={`veh-${v.id}`} value={v.id}>
                      [{v.plate}] {v.brand} {v.model} ({v.type})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <Select
                  id="dijkstra-operator"
                  label="Conductor / Operador"
                  value={selectedOperator}
                  onChange={(e) => setSelectedOperator(e.target.value)}
                  disabled={calculating || submittingDecision}
                >
                  <option value="">-- Ninguno (Cálculo Estándar) --</option>
                  {operators.map((op) => (
                    <option key={`op-${op.id}`} value={op.id}>
                      {op.name} (Lic: {op.licenseNumber})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                id="btn-calculate-dijkstra"
                variant="primary"
                isLoading={calculating}
                disabled={submittingDecision || !origin || !destination}
                className="w-full justify-center"
              >
                <Compass className="h-4 w-4 mr-1.5" />
                Calcular Rutas
              </Button>
            </div>
          </form>
        </Card>

        {error && (
          <Alert variant="error" className="animate-fadeIn">
            {error}
          </Alert>
        )}
      </div>

      {/* Visualización y Resultados */}
      <div className="lg:col-span-8 space-y-8">
        {/* Mapa de Ruta */}
        <div className="relative">
          <RouteMap
            originLat={recommendation?.originLat}
            originLng={recommendation?.originLng}
            destinationLat={recommendation?.destinationLat}
            destinationLng={recommendation?.destinationLng}
            alternatives={recommendation?.alternatives}
            selectedAlternativeIndex={selectedAltIndex}
            onSelectAlternative={(index) => setSelectedAltIndex(index)}
            height="400px"
          />
          {calculating && (
            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs z-10 flex flex-col items-center justify-center rounded-lg">
              <LoadingBlock />
              <span className="text-xs text-slate-400 font-mono mt-2 animate-pulse">
                Ejecutando Dijkstra sobre grafo...
              </span>
            </div>
          )}
        </div>

        {/* Resultados del Cálculo */}
        {recommendation && currentAlternative && (
          <div className="space-y-8 animate-fadeIn">
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" />
                Alternativas Calculadas por Dijkstra
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Lista de Alternativas */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Selecciona una Alternativa
                  </h4>

                  <div className="space-y-3">
                    {recommendation.alternatives.map((alt, index) => {
                      const isSelected = selectedAltIndex === index;
                      const isRecommended = index === 0; // The first is the recommended one (highest score)

                      return (
                        <div
                          key={`alt-${index}`}
                          onClick={() => setSelectedAltIndex(index)}
                          className={`p-4 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10'
                              : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="text-sm font-semibold text-slate-200">{alt.name}</h5>
                            {isRecommended && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                                RECOMENDADA
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-[10px] text-slate-400 block">Distancia</span>
                              <span className="font-semibold text-slate-300">{alt.distanceKm} km</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block">Tiempo Est.</span>
                              <span className="font-semibold text-slate-300">{alt.estimatedDurationMin} min</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block">Score</span>
                              <span className="font-semibold text-indigo-400">{alt.totalScore} / 100</span>
                            </div>
                          </div>

                          <div className="mt-3 flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-mono">
                              Proveedor: {alt.provider}
                            </span>
                            <button
                              type="button"
                              className={`text-xs font-semibold px-3 py-1 rounded transition-all ${
                                isSelected
                                  ? 'bg-indigo-500 text-white'
                                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                              }`}
                            >
                              {isSelected ? 'Seleccionada' : 'Seleccionar'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Acciones de Decisión */}
                  <div className="flex gap-3 pt-2">
                    <Button
                      id="btn-accept-dijkstra-route"
                      variant="primary"
                      onClick={handleAccept}
                      isLoading={submittingDecision}
                      className="flex-1 justify-center py-2.5"
                    >
                      <Check className="h-4 w-4 mr-1.5" />
                      Aceptar Ruta
                    </Button>
                    <Button
                      id="btn-reject-dijkstra-route"
                      variant="secondary"
                      onClick={handleReject}
                      isLoading={submittingDecision}
                      disabled={submittingDecision}
                      className="border border-rose-500/20 text-rose-400 hover:bg-rose-950/20 px-4"
                    >
                      <X className="h-4 w-4 mr-1.5" />
                      Descartar
                    </Button>
                  </div>
                </div>

                {/* Explicación y Scoring ML */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Sugerencia Logística y Predicción ML
                  </h4>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 text-slate-300 space-y-4">
                    <div>
                      <span className="font-bold text-xs text-slate-200 flex items-center gap-1.5 mb-2">
                        <Info className="h-4 w-4 text-indigo-400 shrink-0" />
                        Explicación de la Recomendación
                      </span>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans pl-5.5">
                        {recommendation.recommendationReason}
                      </p>
                    </div>

                    <div className="border-t border-slate-850 pt-3">
                      <span className="font-bold text-xs text-slate-200 flex items-center gap-1.5 mb-2">
                        <RefreshCw className="h-4 w-4 text-emerald-400 shrink-0" />
                        Estado del Modelo ML
                      </span>
                      <p className={`text-xs leading-relaxed font-sans pl-5.5 ${
                        currentAlternative.scoringFactors.isMlUsed ? 'text-emerald-400' : 'text-slate-400'
                      }`}>
                        {currentAlternative.scoringFactors.mlStatus}
                      </p>
                    </div>

                    <div className="border-t border-slate-850 pt-3 space-y-2">
                      <span className="font-bold text-xs text-slate-200 block">Métricas de Puntuación:</span>
                      <div className="grid grid-cols-2 gap-3 pl-2 text-xs">
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-[10px] text-slate-500 block">Score Distancia</span>
                          <span className="font-semibold text-slate-300">
                            {currentAlternative.scoringFactors.distanceScore} / 100
                          </span>
                        </div>
                        <div className="bg-slate-900/60 p-2 rounded border border-slate-850">
                          <span className="text-[10px] text-slate-500 block">Score Duración</span>
                          <span className="font-semibold text-slate-300">
                            {currentAlternative.scoringFactors.durationScore} / 100
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DijkstraRouteCalculator;
