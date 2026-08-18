import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, Badge, EmptyState } from '../../ui';
import { fuelStatusLabel, fuelStatusVariant } from '../../../utils';
import { Trash2 } from 'lucide-react';
import type { FuelRecord } from '../../../types';

interface FuelTableProps {
  records: FuelRecord[];
  getVehicleLabel: (vehicleId: string) => string;
  isAdminOrSupervisor: boolean;
  submitting: boolean;
  onApprove: (id: string) => void;
  onOpenReject: (record: FuelRecord) => void;
  onDelete: (record: FuelRecord) => void;
  onViewPhoto: (url: string) => void;
}

export const FuelTable: React.FC<FuelTableProps> = ({
  records,
  getVehicleLabel,
  isAdminOrSupervisor,
  submitting,
  onApprove,
  onOpenReject,
  onDelete,
  onViewPhoto,
}) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Fecha</TH>
          <TH>Vehículo</TH>
          <TH>Gasolinera</TH>
          <TH>Combustible</TH>
          <TH>Volumen (L)</TH>
          <TH>Costo</TH>
          <TH>Rendimiento</TH>
          <TH>Estado / Evidencia</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {records.length === 0 ? (
          <EmptyState message="No se han registrado recargas de combustible en el sistema." colSpan={isAdminOrSupervisor ? 9 : 8} />
        ) : (
          records.map((r) => (
            <TR key={r.id}>
              <TD className="font-mono text-[10px]">
                {new Date(r.date).toLocaleDateString()}
              </TD>
              <TD className="font-semibold text-slate-100">{getVehicleLabel(r.vehicleId)}</TD>
              <TD>
                <div>{r.gasStation}</div>
                {r.ticketNumber && <div className="text-[10px] text-slate-500 font-mono">No: {r.ticketNumber}</div>}
              </TD>
              <TD>
                <Badge variant="info">{r.fuelType}</Badge>
              </TD>
              <TD className="font-mono">{r.liters} L</TD>
              <TD className="font-bold text-emerald-400 font-mono">${r.cost.toFixed(2)}</TD>
              <TD className="font-bold text-slate-200 font-mono">
                {r.fuelEfficiency ? `${r.fuelEfficiency.toFixed(2)} km/L` : 'N/A'}
              </TD>
              <TD>
                <div className="flex flex-col gap-1.5 items-start">
                  <Badge variant={fuelStatusVariant(r.status)}>
                    {fuelStatusLabel(r.status)}
                  </Badge>
                  {r.rejectionReason && (
                    <span className="text-[9px] text-rose-400 max-w-[150px] break-words">
                      Motivo: {r.rejectionReason}
                    </span>
                  )}
                  {r.ticketPhoto && (
                    <button
                      type="button"
                      onClick={() => onViewPhoto(r.ticketPhoto || '')}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 underline font-bold cursor-pointer bg-transparent border-none p-0"
                    >
                      Ver Evidencia
                    </button>
                  )}
                </div>
              </TD>
              <TD className="text-right">
                <div className="flex justify-end gap-1.5">
                  {isAdminOrSupervisor && r.status === 'PENDING' && (
                    <>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => onApprove(r.id)}
                        title="Aprobar Recarga"
                        disabled={submitting}
                      >
                        Aprobar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onOpenReject(r)}
                        title="Rechazar Recarga"
                        disabled={submitting}
                      >
                        Rechazar
                      </Button>
                    </>
                  )}
                  {isAdminOrSupervisor && (
                    <Button variant="danger" size="sm" onClick={() => onDelete(r)} title="Eliminar Registro">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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