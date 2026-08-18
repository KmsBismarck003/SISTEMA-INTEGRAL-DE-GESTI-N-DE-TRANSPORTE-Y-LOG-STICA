import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from '../../ui/Modal';
import { Pagination } from '../../ui/Pagination';
import { Badge } from '../../ui/Badge';

import { LoadingBlock } from '../../ui/Spinner';
import { deliveryStatusLabel, deliveryStatusVariant } from '../../../utils/status';
import { fetchDeliveries } from '../../../services/deliveries.service';
import { fetchRoutes } from '../../../services/routes.service';
import { fetchVehicles } from '../../../services/vehicles.service';
import { fetchOperators } from '../../../services/operators.service';
import { Package, Truck, User, Calendar, Clock, MapPin, AlertTriangle, ArrowRight } from 'lucide-react';
import type { Client, Delivery, Operator, Route, Vehicle } from '../../../types';

interface ClientHistoryModalProps {
  client: Client | null;
  onClose: () => void;
}

const itemsPerPage = 8;

const formatDate = (dateStr: string) => {
  try {
    return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

const StatBox: React.FC<{ label: string; value: number; accent?: string }> = ({ label, value, accent = '' }) => (
  <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
    <p className={`text-lg font-bold leading-tight ${accent || 'text-[var(--text-primary)]'}`}>{value}</p>
    <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)] mt-0.5">{label}</p>
  </div>
);

export const ClientHistoryModal: React.FC<ClientHistoryModalProps> = ({ client, onClose }) => {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (!client) {
      setDeliveries([]);
      return;
    }
    setLoading(true);
    setError(null);
    setCurrentPage(1);
    Promise.all([fetchDeliveries(), fetchRoutes(), fetchVehicles(), fetchOperators()])
      .then(([delData, routeData, vehData, opData]) => {
        setRoutes(routeData);
        setVehicles(vehData);
        setOperators(opData);
        setDeliveries(
          delData
            .filter((d) => d.clientId === client.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        );
      })
      .catch((err) => {
        console.error(err);
        setError('Error al cargar el historial de servicios del cliente.');
      })
      .finally(() => setLoading(false));
  }, [client]);


  const getVehicleLabel = useCallback(
    (id: string) => {
      const v = vehicles.find((x) => x.id === id);
      return v ? `${v.brand} ${v.model} (${v.plate})` : '—';
    },
    [vehicles]
  );
  const getOperatorName = useCallback(
    (id: string) => operators.find((x) => x.id === id)?.name ?? '—',
    [operators]
  );

  const summary = useMemo(() => {
    const total = deliveries.length;
    const completed = deliveries.filter((d) => d.status === 'COMPLETADO' || d.status === 'ENTREGADO').length;
    const inProgress = deliveries.filter((d) => d.status === 'PENDING' || d.status === 'EN_RUTA' || d.status === 'RETORNANDO').length;
    const rejected = deliveries.filter((d) => d.status === 'CANCELADO' || d.status === 'REBOTADO').length;
    const delayed = deliveries.filter((d) => d.delayMin > 0).length;
    const incidents = deliveries.reduce((sum, d) => sum + (d.incidents ? d.incidents.length : 0), 0);
    return { total, completed, inProgress, rejected, delayed, incidents };
  }, [deliveries]);

  const paginatedDeliveries = deliveries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <Modal
      isOpen={client !== null}
      onClose={onClose}
      title={client ? `Historial de Servicios · ${client.name}` : 'Historial de Servicios'}
      size="xl"
    >
      {loading ? (
        <div className="py-10">
          <LoadingBlock />
        </div>
      ) : error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : deliveries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-[var(--text-muted)]">
          <Package className="h-8 w-8" />
          <p className="text-xs">Este cliente no tiene entregas registradas.</p>
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            <StatBox label="Total de Despachos" value={summary.total} />
            <StatBox label="Concluidos" value={summary.completed} accent="text-[var(--success)]" />
            <StatBox label="En Curso" value={summary.inProgress} accent="text-[var(--warning)]" />
            <StatBox label="Rechazados" value={summary.rejected} accent="text-[var(--danger)]" />
            <StatBox label="Retrasos" value={summary.delayed} accent="text-amber-400" />
            <StatBox label="Incidencias" value={summary.incidents} accent="text-[var(--danger)]" />
          </div>

          <div className="space-y-2">
            {paginatedDeliveries.map((d) => {
              const route = routes.find((r) => r.id === d.routeId);
              return (
                <div
                  key={d.id}
                  className="flex flex-col lg:flex-row lg:items-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div className="min-w-[150px]">
                    <div className="font-mono text-xs font-bold text-[var(--accent)]">{d.deliveryCode}</div>
                    <div className="flex items-center gap-1 mt-1 text-[11px] text-[var(--text-secondary)]">
                      <Calendar className="h-3 w-3" />
                      {formatDate(d.date)}
                      <Clock className="h-3 w-3 ml-1" />
                      {d.scheduledTime}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    {route && (
                      <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <MapPin className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        <span className="flex items-center gap-1 truncate">
                          <span className="truncate">{route.origin}</span>
                          <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                          <span className="truncate">{route.destination}</span>
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[var(--text-muted)]">
                      <Truck className="h-3 w-3 shrink-0" />
                      <span className="truncate">{getVehicleLabel(d.vehicleId)}</span>
                      <User className="h-3 w-3 ml-1 shrink-0" />
                      <span className="truncate">{getOperatorName(d.operatorId)}</span>
                    </div>
                  </div>

                  <div className="min-w-[130px]">
                    {d.cargoType && (
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {d.cargoType}
                        {d.cargoWeightKg ? ` · ${d.cargoWeightKg} kg` : ''}
                        {d.cargoQuantity ? ` · x${d.cargoQuantity}` : ''}
                      </div>
                    )}
                    {d.delayMin > 0 && (
                      <div className="flex items-center gap-1 mt-0.5 text-[10px] text-amber-400">
                        <AlertTriangle className="h-3 w-3" /> Retraso {d.delayMin} min
                      </div>
                    )}
                    {d.incidents && d.incidents.length > 0 && (
                      <div className="flex items-center gap-1 mt-0.5 text-[10px] text-[var(--danger)]">
                        <AlertTriangle className="h-3 w-3" /> {d.incidents.length} incidencia(s)
                      </div>
                    )}
                  </div>

                  <Badge variant={deliveryStatusVariant(d.status)}>
                    {deliveryStatusLabel(d.status)}
                  </Badge>
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={deliveries.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </Modal>
  );
};
export default ClientHistoryModal;