import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useMyDeliveries } from '../../../hooks/useMyDeliveries';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Pagination } from '../../../components/ui/Pagination';
import {
  Clock, Calendar, CheckCircle, ArrowRight,
  Truck, MapPin, AlertTriangle, Package
} from 'lucide-react';
import { IncidentReportModal } from './IncidentReportModal';
import { ConfirmDeliveryModal } from './ConfirmDeliveryModal';

const STATUS_LABEL: Record<string, string> = {
  PENDING:    'Pendiente',
  EN_RUTA:    'En Tránsito',
  ENTREGADO:  'Entregado',
  RETORNANDO: 'En Retorno',
  COMPLETADO: 'Concluido',
  CANCELADO:  'Cancelado',
  REBOTADO:   'Rebotado',
};

const STATUS_VARIANT: Record<string, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  PENDING:    'default',
  EN_RUTA:    'info',
  ENTREGADO:  'success',
  RETORNANDO: 'warning',
  COMPLETADO: 'success',
  CANCELADO:  'danger',
  REBOTADO:   'warning',
};

export const MyDeliveriesTab: React.FC = () => {
  const { user } = useAuth();
  const {
    operatorProfile, myDeliveries, clients, routes, vehicles,
    loading, error, updateStatus, confirmDelivery, submitIncident,
  } = useMyDeliveries(user);

  const [reportingIncidentId, setReportingIncidentId] = useState<string | null>(null);
  const [confirmingDeliveryId, setConfirmingDeliveryId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination when the deliveries list changes
  useEffect(() => {
    setCurrentPage(1);
  }, [myDeliveries]);

  const totalItems = myDeliveries.length;
  const paginatedDeliveries = myDeliveries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSubmitIncident = async (payload: {
    type: string; description: string; vehicleDamage: boolean;
    damageDescription: string; damagePhoto: string; targetStatus: string;
  }) => {
    if (!reportingIncidentId) return;
    setSubmitting(true);
    try {
      await submitIncident(reportingIncidentId, {
        type: payload.type, description: payload.description,
        vehicleDamage: payload.vehicleDamage, damageDescription: payload.damageDescription,
        damagePhoto: payload.damagePhoto, time: new Date().toISOString(),
      }, payload.targetStatus);
      setReportingIncidentId(null);
    } catch (err) {
      console.error(err);
      alert('Error al registrar incidencia.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelivery = async (payload: { arrivedOk: boolean; evidence: string; notes: string }) => {
    if (!confirmingDeliveryId) return;
    setSubmitting(true);
    try {
      await confirmDelivery(confirmingDeliveryId, payload);
      setConfirmingDeliveryId(null);
    } catch (err: any) {
      console.error(err);
      alert('Error al confirmar la entrega.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try { await updateStatus(id, status); }
    catch (err) { console.error(err); alert('Error al actualizar el estado.'); }
  };

  const getClient  = (id: string) => clients.find((c) => c.id === id);
  const getRoute   = (id: string) => routes.find((r) => r.id === id);
  const getVehicle = (id: string) => vehicles.find((v) => v.id === id);

  return (
    <div className="space-y-8">
      {operatorProfile && (
        <Alert variant="info">
          Sesión activa: <strong className="text-[var(--text-primary)]">{operatorProfile.name}</strong> — Mostrando despachos asignados.
        </Alert>
      )}
      {error && !operatorProfile && <Alert variant="warning">{error}</Alert>}

      {loading ? (
        <LoadingBlock />
      ) : myDeliveries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 gap-3">
            <Package className="h-8 w-8 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-muted)]">No tienes entregas programadas asignadas.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-4">
          {paginatedDeliveries.map((d) => {
            const client  = getClient(d.clientId);
            const route   = getRoute(d.routeId);
            const vehicle = getVehicle(d.vehicleId);

            return (
              <Card key={d.id}>
                <CardContent>
                  <div className="flex flex-col md:flex-row gap-5">
                    {/* Left: Route Info */}
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--accent)] bg-[var(--accent-subtle)] px-2 py-0.5 rounded">
                          {d.deliveryCode}
                        </span>
                        <Badge variant={STATUS_VARIANT[d.status] ?? 'default'}>
                          {STATUS_LABEL[d.status] ?? d.status}
                        </Badge>
                        {(d.overdue || d.returnOverdue) && (
                          <Badge variant="warning">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            {d.returnOverdue ? 'Retorno vencido' : 'Viaje vencido'}
                          </Badge>
                        )}
                      </div>

                      {route && (
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)] mb-2">{route.name}</p>
                          <div className="border-l-2 border-[var(--border-base)] pl-3 space-y-1.5 text-xs">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-[var(--accent)] shrink-0" />
                              <span className="text-[var(--text-muted)]">Origen:</span>
                              <span className="text-[var(--text-secondary)] font-medium">{route.origin}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-[var(--danger)] shrink-0" />
                              <span className="text-[var(--text-muted)]">Destino:</span>
                              <span className="text-[var(--text-secondary)] font-medium">{route.destination}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Center: Client & Cargo */}
                    <div className="flex-1 space-y-3 border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-5 text-xs">
                      {client && (
                        <div>
                          <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide mb-1">Destinatario</p>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{client.name}</p>
                          <div className="flex items-start gap-1.5 mt-1 text-[var(--text-muted)]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                            <span>
                              {client.address
                                ? `${client.address.street}, ${client.address.city}, ${client.address.state} CP ${client.address.zipCode}`
                                : 'Sin dirección registrada'}
                            </span>
                          </div>
                        </div>
                      )}

                      {vehicle && (
                        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                          <Truck className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                          <span>
                            {vehicle.brand} {vehicle.model}
                            <span className="font-mono text-[var(--accent)] ml-1">({vehicle.plate})</span>
                          </span>
                        </div>
                      )}

                      {d.cargoType && (
                        <div>
                          <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide mb-0.5">Carga</p>
                          <p className="text-[var(--text-secondary)]">
                            {d.cargoType}
                            {d.cargoWeightKg ? ` · ${d.cargoWeightKg} kg` : ''}
                            {d.cargoQuantity ? ` · x${d.cargoQuantity}` : ''}
                          </p>
                          {d.cargoDescription && (
                            <p className="text-xs text-[var(--text-muted)]">{d.cargoDescription}</p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Date & Actions */}
                    <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-5 min-w-[190px]">
                      <div>
                        <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide mb-1">Horario</p>
                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>{new Date(d.date).toLocaleDateString()}</span>
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>{d.scheduledTime}</span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col gap-2">
                        {d.status === 'PENDING' && (
                          <Button variant="primary" size="sm" className="w-full justify-center" onClick={() => handleUpdateStatus(d.id, 'EN_RUTA')}>
                            Iniciar Viaje <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        )}

                        {d.status === 'EN_RUTA' && (
                          <>
                            <Button variant="success" size="sm" className="w-full justify-center" onClick={() => setConfirmingDeliveryId(d.id)}>
                              <CheckCircle className="h-3.5 w-3.5" /> Confirmar Entrega
                            </Button>
                            <Button variant="secondary" size="sm" className="w-full justify-center" onClick={() => setReportingIncidentId(d.id)}>
                              <AlertTriangle className="h-3.5 w-3.5" /> Reportar Incidente
                            </Button>
                          </>
                        )}

                        {d.status === 'ENTREGADO' && (
                          <>
                            <Badge variant="success" className="text-center justify-center py-1">Entregado — Esperando retorno</Badge>
                            <Button variant="primary" size="sm" className="w-full justify-center" onClick={() => handleUpdateStatus(d.id, 'RETORNANDO')}>
                              Iniciar Retorno
                            </Button>
                          </>
                        )}

                        {d.status === 'RETORNANDO' && (
                          <>
                            <Badge variant="warning" className="text-center justify-center py-1">En Retorno a Base</Badge>
                            <Button variant="success" size="sm" className="w-full justify-center" onClick={() => handleUpdateStatus(d.id, 'COMPLETADO')}>
                              Confirmar Llegada a Base
                            </Button>
                          </>
                        )}

                        {d.status === 'COMPLETADO' && (
                          <Badge variant="success" className="text-center justify-center py-1">Viaje Concluido</Badge>
                        )}
                        {d.status === 'CANCELADO' && (
                          <Badge variant="danger" className="text-center justify-center py-1">Cancelado</Badge>
                        )}
                        {d.status === 'REBOTADO' && (
                          <Badge variant="warning" className="text-center justify-center py-1">Rebotado / Cliente Ausente</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {d.incidents && d.incidents.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                      <p className="text-xs font-semibold text-[var(--warning)] uppercase tracking-wide">Incidentes registrados</p>
                      {d.incidents.map((inc, index) => (
                        <div key={index} className="text-xs bg-[var(--warning-subtle)] border border-amber-500/15 px-3 py-2 rounded-md text-[var(--text-secondary)] leading-relaxed">
                          <strong className="text-[var(--text-primary)]">{new Date(inc.time).toLocaleTimeString()}:</strong>{' '}{inc.description}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          </div>
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <IncidentReportModal
        isOpen={reportingIncidentId !== null}
        submitting={submitting}
        onConfirm={handleSubmitIncident}
        onClose={() => setReportingIncidentId(null)}
      />
      <ConfirmDeliveryModal
        isOpen={confirmingDeliveryId !== null}
        submitting={submitting}
        onConfirm={handleConfirmDelivery}
        onClose={() => setConfirmingDeliveryId(null)}
      />
    </div>
  );
};
export default MyDeliveriesTab;