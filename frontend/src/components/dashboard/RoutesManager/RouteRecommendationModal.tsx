import React, { useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';
import {
  requestRouteRecommendation,
  acceptRouteRecommendation,
  rejectRouteRecommendation,
} from '../../../services/routing.service';
import type { RouteRecommendation } from '../../../services/routing.service';
import { RouteMap } from './RouteMap';
import { RouteAlternativeList } from './RouteAlternativeList';
import { RouteRecommendationFactors } from './RouteRecommendationFactors';
import { RouteRecommendationHistory } from './RouteRecommendationHistory';
import { Compass, Award, Zap, Check, X, Info } from 'lucide-react';

interface RouteRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RouteRecommendationModal: React.FC<RouteRecommendationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<RouteRecommendation | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState<number>(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState<number>(0); // to refresh history component

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) {
      setError('Por favor ingrese origen y destino.');
      return;
    }

    setLoading(true);
    setError(null);
    setRecommendation(null);
    setSelectedAltIndex(0);
    setSuccessMessage(null);

    try {
      const res = await requestRouteRecommendation({
        origin: origin.trim(),
        destination: destination.trim(),
      });
      setRecommendation(res);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Error al obtener las recomendaciones logísticas de ruta.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!recommendation) return;
    setDecisionLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await acceptRouteRecommendation(recommendation.id, selectedAltIndex);
      setSuccessMessage('Recomendación de ruta aceptada y aplicada al sistema con éxito.');
      setRecommendation(null);
      setOrigin('');
      setDestination('');
      setHistoryKey((prev) => prev + 1); // refresh history
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Error al aceptar la recomendación.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!recommendation) return;
    setDecisionLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await rejectRouteRecommendation(recommendation.id);
      setSuccessMessage('Recomendación de ruta rechazada correctamente.');
      setRecommendation(null);
      setOrigin('');
      setDestination('');
      setHistoryKey((prev) => prev + 1); // refresh history
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Error al rechazar la recomendación.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const currentAlternative =
    recommendation && recommendation.alternatives && recommendation.alternatives.length > selectedAltIndex
      ? recommendation.alternatives[selectedAltIndex]
      : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Recomendador Logístico de Rutas"
      size="xl"
    >
      <div className="space-y-8 max-h-[80vh] overflow-y-auto pr-1">
        {/* Search input form */}
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <Input
            label="Ciudad u Origen"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Ej: CEDIS Norte CDMX"
            required
            disabled={loading || decisionLoading}
          />
          <Input
            label="Ciudad o Destino"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Ej: Sucursal Querétaro"
            required
            disabled={loading || decisionLoading}
          />
          <Button type="submit" variant="primary" isLoading={loading} disabled={decisionLoading} className="w-full">
            <Compass className="h-4 w-4 mr-1.5" />
            Buscar Recomendación
          </Button>
        </form>

        {error && <Alert variant="error">{error}</Alert>}
        {successMessage && <Alert variant="success">{successMessage}</Alert>}

        {recommendation && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
            {/* Left side: Options and Factors */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-indigo-400" />
                Alternativas Reales Disponibles ({recommendation.alternatives?.length || 0} opciones)
              </h4>

              {recommendation.alternatives && (
                <RouteAlternativeList
                  alternatives={recommendation.alternatives}
                  selectedAlternativeIndex={selectedAltIndex}
                  onSelectAlternative={(index) => setSelectedAltIndex(index)}
                />
              )}

              {currentAlternative && (
                <RouteRecommendationFactors alternative={currentAlternative} />
              )}

              {/* Explanatory callout from the calculation reasoning */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 space-y-1.5 text-xs">
                <span className="font-bold text-slate-200 flex items-center gap-1">
                  <Info className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                  Razonamiento de la Recomendación
                </span>
                <p className="text-xxs text-slate-400 leading-relaxed whitespace-pre-line font-sans">
                  {recommendation.recommendationReason}
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-2">
                <Button
                  variant="primary"
                  onClick={handleAccept}
                  isLoading={decisionLoading}
                  className="flex-1 justify-center"
                >
                  <Check className="h-4 w-4 mr-1.5" />
                  Aceptar Ruta Seleccionada
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleReject}
                  isLoading={decisionLoading}
                  disabled={decisionLoading}
                  className="border border-rose-500/20 text-rose-400 hover:bg-rose-950/20"
                >
                  <X className="h-4 w-4 mr-1.5" />
                  Rechazar
                </Button>
              </div>
            </div>

            {/* Right side: Map visualization */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-indigo-400" />
                Visualización Geográfica
              </h4>

              {currentAlternative ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800 flex justify-between items-center text-xs">
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-mono">Nombre</span>
                      <span className="font-bold text-slate-200">{currentAlternative.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-mono">Distancia</span>
                      <span className="text-slate-300">{currentAlternative.distanceKm} km</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-mono">Duración</span>
                      <span className="text-slate-300">{currentAlternative.estimatedDurationMin} min</span>
                    </div>
                  </div>

                  {currentAlternative.originLat && currentAlternative.destinationLat ? (
                    <RouteMap
                      originLat={currentAlternative.originLat}
                      originLng={currentAlternative.originLng}
                      destinationLat={currentAlternative.destinationLat}
                      destinationLng={currentAlternative.destinationLng}
                      geometry={currentAlternative.geometry}
                      height="350px"
                    />
                  ) : (
                    <div className="h-[350px] flex items-center justify-center bg-slate-950 border border-slate-850 rounded-xl">
                      <span className="text-xs text-slate-500 italic">
                        La alternativa no posee coordenadas geográficas para visualizar.
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-[350px] flex items-center justify-center bg-slate-950 border border-slate-850 rounded-xl">
                  <span className="text-xs text-slate-500 italic">
                    Seleccione una opción para visualizar en el mapa.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* History / Log Section at the bottom */}
        <div className="pt-6 border-t border-slate-800">
          <RouteRecommendationHistory key={historyKey} />
        </div>

        <div className="flex justify-end pt-3">
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default RouteRecommendationModal;
