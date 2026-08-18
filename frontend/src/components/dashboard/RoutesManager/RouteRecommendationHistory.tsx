import React, { useEffect, useState } from 'react';
import { getRouteRecommendationsHistory } from '../../../services/routing.service';
import type { RouteRecommendation } from '../../../services/routing.service';
import { Card, LoadingBlock, Alert, Modal, Button, Pagination } from '../../ui';
import { useVehicles } from '../../../hooks/useVehicles';
import { RouteMap } from './RouteMap';
import { RouteAlternativeList } from './RouteAlternativeList';
import { RouteRecommendationFactors } from './RouteRecommendationFactors';
import { History, Eye, Info } from 'lucide-react';

export const RouteRecommendationHistory: React.FC = () => {
  const { vehicles, loading: loadingVehicles } = useVehicles();
  const [history, setHistory] = useState<RouteRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail Modal State
  const [selectedRec, setSelectedRec] = useState<RouteRecommendation | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState<number>(0);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalItems = history.length;
  const paginatedHistory = history.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getRouteRecommendationsHistory();
      setHistory(data);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Error al cargar el histórico de recomendaciones.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/20">
            ACEPTADA
          </span>
        );
      case 'REJECTED':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/20">
            RECHAZADA
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            PENDIENTE
          </span>
        );
    }
  };

  const getVehiclePlate = (vehicleId?: string) => {
    if (!vehicleId) return '-';
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    return vehicle ? vehicle.plate : '-';
  };

  const handleOpenDetails = (rec: RouteRecommendation) => {
    setSelectedRec(rec);
    setSelectedAltIndex(rec.selectedAlternativeIndex ?? 0);
  };

  const handleCloseDetails = () => {
    setSelectedRec(null);
  };

  const isDataLoading = loading || loadingVehicles;

  if (isDataLoading) return <LoadingBlock />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const currentAlternative =
    selectedRec && selectedRec.alternatives && selectedRec.alternatives.length > selectedAltIndex
      ? selectedRec.alternatives[selectedAltIndex]
      : null;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-sm font-bold text-slate-200 flex items-center gap-1.5 font-sans">
          <History className="h-4 w-4 text-indigo-400" />
          Mis análisis de rutas
        </h4>
        <button
          onClick={fetchHistory}
          className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
        >
          Actualizar
        </button>
      </div>

      {history.length === 0 ? (
        <Card className="p-6 text-center text-xs text-slate-500 italic">
          No hay análisis de rutas registrados en el sistema aún.
        </Card>
      ) : (
        <div className="rounded-lg border border-slate-800 bg-slate-900/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                  <th className="p-3 font-semibold">Fecha</th>
                  <th className="p-3 font-semibold">Origen</th>
                  <th className="p-3 font-semibold">Destino</th>
                  <th className="p-3 font-semibold">Vehículo</th>
                  <th className="p-3 font-semibold">Ruta recomendada</th>
                  <th className="p-3 font-semibold">Ruta seleccionada</th>
                  <th className="p-3 font-semibold text-center">Score</th>
                  <th className="p-3 font-semibold">Estado</th>
                  <th className="p-3 font-semibold text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {paginatedHistory.map((rec) => {
                  const dateStr = new Date(rec.calculatedAt).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  });
                  
                  const recAlternative = rec.alternatives?.[0];
                  const selectedAlternative =
                    rec.selectedAlternativeIndex !== undefined && rec.selectedAlternativeIndex !== null
                      ? rec.alternatives?.[rec.selectedAlternativeIndex]
                      : null;

                  // Selected score or recommended score
                  const displayScore = selectedAlternative?.totalScore ?? recAlternative?.totalScore ?? '-';

                  return (
                    <tr key={rec.id} className="hover:bg-slate-900/60 transition-colors">
                      <td className="p-3 whitespace-nowrap font-mono text-[10px] text-slate-400">
                        {dateStr}
                      </td>
                      <td className="p-3 max-w-[150px] truncate" title={rec.origin}>
                        {rec.origin}
                      </td>
                      <td className="p-3 max-w-[150px] truncate" title={rec.destination}>
                        {rec.destination}
                      </td>
                      <td className="p-3 font-semibold text-slate-200">
                        {getVehiclePlate(rec.vehicleId)}
                      </td>
                      <td className="p-3 text-slate-400">
                        {recAlternative?.name || '-'}
                      </td>
                      <td className="p-3 font-medium text-indigo-400">
                        {rec.status === 'ACCEPTED' ? (
                          selectedAlternative?.name || `Alternativa #${rec.selectedAlternativeIndex! + 1}`
                        ) : rec.status === 'REJECTED' ? (
                          <span className="text-rose-500 line-through">Rechazada</span>
                        ) : (
                          <span className="text-slate-500 italic">Pendiente</span>
                        )}
                      </td>
                      <td className="p-3 text-center font-semibold font-mono text-slate-200">
                        {displayScore}
                      </td>
                      <td className="p-3">
                        {getStatusBadge(rec.status)}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleOpenDetails(rec)}
                          className="text-indigo-400 hover:text-indigo-300 transition-colors"
                          title="Ver detalles del análisis"
                        >
                          <Eye className="h-4 w-4 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Details View Modal */}
      {selectedRec && (
        <Modal
          isOpen={true}
          onClose={handleCloseDetails}
          title="Detalle del Análisis de Ruta"
          size="xl"
        >
          <div className="space-y-8 max-h-[75vh] overflow-y-auto pr-1">
            {/* Context Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-850 text-xs">
              <div>
                <span className="text-slate-500 block uppercase font-mono text-[9px]">Fecha análisis</span>
                <span className="font-semibold text-slate-300">
                  {new Date(selectedRec.calculatedAt).toLocaleString('es-ES')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-mono text-[9px]">Vehículo</span>
                <span className="font-semibold text-slate-300">
                  {getVehiclePlate(selectedRec.vehicleId)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-mono text-[9px]">Operador</span>
                <span className="font-semibold text-slate-300">
                  {selectedRec.requestedBy}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-mono text-[9px]">Estado decisión</span>
                <div className="mt-0.5">{getStatusBadge(selectedRec.status)}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Side: Map Visualizer */}
              <div className="lg:col-span-7 space-y-4">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Visualización de alternativas
                </h5>

                {selectedRec.originLat && selectedRec.destinationLat ? (
                  <RouteMap
                    originLat={selectedRec.originLat}
                    originLng={selectedRec.originLng}
                    destinationLat={selectedRec.destinationLat}
                    destinationLng={selectedRec.destinationLng}
                    alternatives={selectedRec.alternatives}
                    selectedAlternativeIndex={selectedAltIndex}
                    onSelectAlternative={(index) => setSelectedAltIndex(index)}
                    height="320px"
                  />
                ) : (
                  <div className="h-[320px] flex items-center justify-center bg-slate-950 border border-slate-850 rounded-xl">
                    <span className="text-xs text-slate-500 italic">
                      Este análisis no posee coordenadas geográficas para visualizar.
                    </span>
                  </div>
                )}

                {/* Recommendation Reason */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 text-slate-300 space-y-2">
                  <span className="font-bold text-xs text-slate-200 flex items-center gap-1.5">
                    <Info className="h-4 w-4 text-indigo-400 shrink-0" />
                    Razonamiento registrado
                  </span>
                  <p className="text-xxs text-slate-400 leading-relaxed whitespace-pre-line font-sans pl-5.5">
                    {selectedRec.recommendationReason}
                  </p>
                </div>
              </div>

              {/* Right Side: Options list and detailed metrics */}
              <div className="lg:col-span-5 space-y-4">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Comparación
                </h5>

                {selectedRec.alternatives && (
                  <RouteAlternativeList
                    alternatives={selectedRec.alternatives}
                    selectedAlternativeIndex={selectedAltIndex}
                    onSelectAlternative={(index) => setSelectedAltIndex(index)}
                  />
                )}

                {currentAlternative && (
                  <RouteRecommendationFactors alternative={currentAlternative} />
                )}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <Button variant="secondary" onClick={handleCloseDetails}>
                Cerrar detalle
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default RouteRecommendationHistory;
