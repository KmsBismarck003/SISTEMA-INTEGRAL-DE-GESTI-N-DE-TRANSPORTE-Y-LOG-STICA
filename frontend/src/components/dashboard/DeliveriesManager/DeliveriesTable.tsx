import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, Badge, EmptyState } from '../../ui';
import { deliveryStatusLabel, deliveryStatusVariant } from '../../../utils';
import { Calendar, Clock, Truck, User, CheckCircle, XCircle, ArrowRight, History, AlertTriangle } from 'lucide-react';
import type { Delivery } from '../../../types';

interface DeliveriesTableProps {
  deliveries: Delivery[];
  isPowerUser: boolean;
  getClientName: (id: string) => string;
  getRouteName: (id: string) => string;
  getVehiclePlate: (id: string) => string;
  getOperatorName: (id: string) => string;
  onOpenTimeline: (d: Delivery) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onOpenIncidentReporting: (id: string, status: string) => void;
  onOpenLogbook: (d: Delivery) => void;
  onOpenIncidents: (d: Delivery) => void;
}

const formatDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
};

export const DeliveriesTable: React.FC<DeliveriesTableProps> = ({
  deliveries,
  isPowerUser,
  getClientName,
  getRouteName,
  getVehiclePlate,
  getOperatorName,
  onOpenTimeline,
  onUpdateStatus,
  onOpenIncidentReporting,
  onOpenLogbook,
  onOpenIncidents,
}) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Código / Cliente</TH>
          <TH>Ruta</TH>
          <TH>Asignaciones</TH>
          <TH className="text-center">Horario</TH>
          <TH className="text-center">Estado</TH>
          <TH className="text-right">Controles Operativos</TH>
        </TR>
      </THead>
      <TBody>
        {deliveries.length === 0 ? (
          <EmptyState message="No se encontraron despachos." colSpan={6} />
        ) : (
          deliveries.map((d) => (
            <TR key={d.id}>
              <TD>
                <div className="font-mono text-indigo-400 font-bold text-xxs uppercase">{d.deliveryCode}</div>
                <div className="text-slate-200 font-medium truncate max-w-[180px]">{getClientName(d.clientId)}</div>
              </TD>
              <TD>
                <div className="text-slate-300 font-semibold">{getRouteName(d.routeId)}</div>
                <div className="text-[10px] text-slate-500">Est. {d.estimatedDurationMin} min</div>
                {d.actualDurationMin != null && (
                  <div className="text-[10px] text-indigo-400 font-semibold">
                    Real {d.actualDurationMin} min{d.delayMin > 0 ? ` · Retraso ${d.delayMin} min` : ''}
                  </div>
                )}
                {d.cargoType && (
                  <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                    {d.cargoType}{d.cargoWeightKg ? ` · ${d.cargoWeightKg} kg` : ''}{d.cargoQuantity ? ` · x${d.cargoQuantity}` : ''}
                  </div>
                )}
              </TD>
              <TD className="text-slate-400 font-sans">
                <div className="flex items-center gap-1">
                  <Truck className="h-3 w-3 text-slate-500" />
                  <span className="truncate text-xxs">{getVehiclePlate(d.vehicleId)}</span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <User className="h-3 w-3 text-slate-500" />
                  <span className="truncate text-xxs">{getOperatorName(d.operatorId)}</span>
                </div>
              </TD>
              <TD className="text-center">
                <div className="flex flex-col items-center">
                  <span className="text-slate-300 font-medium flex items-center gap-1 text-[11px]">
                    <Calendar className="h-3 w-3 text-slate-500" />
                    {formatDate(d.date)}
                  </span>
                  <span className="text-[10px] text-indigo-400 font-semibold mt-0.5 flex items-center gap-0.5">
                    <Clock className="h-3 w-3 text-slate-500" />
                    {d.scheduledTime}
                  </span>
                </div>
              </TD>
              <TD className="text-center">
                <Badge variant={deliveryStatusVariant(d.status)}>
                  {deliveryStatusLabel(d.status)}
                </Badge>
                {d.overdue && (
                  <span className="mt-1 flex items-center justify-center gap-1 text-[9px] text-amber-400 font-bold uppercase tracking-wider" title="El viaje excede la duración estimada de la ruta">
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" strokeWidth={2.5} />
                    Viaje vencido
                  </span>
                )}
                {d.returnOverdue && (
                  <span className="mt-1 flex items-center justify-center gap-1 text-[9px] text-amber-400 font-bold uppercase tracking-wider" title="El retorno excede la duración estimada de la ruta">
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" strokeWidth={2.5} />
                    Retorno vencido
                  </span>
                )}
                {d.incidents && d.incidents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenIncidents(d)}
                    className="mt-1 flex items-center gap-1 text-[9px] text-amber-400 hover:text-amber-300 font-semibold leading-tight max-w-[120px] mx-auto cursor-pointer bg-transparent border-none p-0"
                    title="Ver historial de incidencias"
                  >
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0" strokeWidth={2.5} />
                    <span className="truncate">{d.incidents[d.incidents.length - 1].description}</span>
                  </button>
                )}
              </TD>
              <TD className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  {isPowerUser && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenTimeline(d)}
                      title="Ver historial de cambios del despacho"
                    >
                      <History className="h-3.5 w-3.5" />
                    </Button>
                  )}

                  {d.status === 'PENDING' && isPowerUser && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onUpdateStatus(d.id, 'EN_RUTA')}
                    >
                      <span>Despachar</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  )}

                  {d.status === 'EN_RUTA' && isPowerUser && (
                    <div className="flex gap-1.5">
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => onUpdateStatus(d.id, 'ENTREGADO')}
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onOpenIncidentReporting(d.id, 'CANCELADO')}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenIncidentReporting(d.id, 'EN_RUTA')}
                      >
                        Demora
                      </Button>
                    </div>
                  )}

                  {d.status === 'ENTREGADO' && (
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenLogbook(d)}
                        title="Ver Bitácora de Entrega"
                      >
                        Ver Bitácora
                      </Button>
                      {isPowerUser && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onUpdateStatus(d.id, 'RETORNANDO')}
                          title="Registrar retorno del vehículo a la base"
                        >
                          Iniciar Retorno
                        </Button>
                      )}
                    </div>
                  )}

                  {d.status === 'RETORNANDO' && (
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenLogbook(d)}
                        title="Ver Bitácora de Entrega"
                      >
                        Ver Bitácora
                      </Button>
                      {isPowerUser && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => onUpdateStatus(d.id, 'COMPLETADO')}
                          title="Cerrar el viaje y liberar el vehículo"
                        >
                          Cerrar Viaje
                        </Button>
                      )}
                    </div>
                  )}

                  {d.status === 'COMPLETADO' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenLogbook(d)}
                      title="Ver Bitácora de Entrega"
                    >
                      Ver Bitácora
                    </Button>
                  )}

                  {(d.status === 'CANCELADO' || d.status === 'REBOTADO') && (
                    <span className="text-[10px] text-slate-500 font-mono italic">
                      {d.status === 'CANCELADO' ? 'Cancelado' : 'Rebotado'}
                    </span>
                  )}
                </div>
              </TD>
            </TR>
          ))
        )}
      </TBody>
    </Table>
  </Card>
);