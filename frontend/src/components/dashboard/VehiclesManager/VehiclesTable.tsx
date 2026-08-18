import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, Badge, EmptyState } from '../../ui';
import { vehicleStatusLabel, vehicleStatusVariant } from '../../../utils';
import { Edit3, Trash2, Eye } from 'lucide-react';
import type { Vehicle } from '../../../types';

interface VehiclesTableProps {
  vehicles: Vehicle[];
  isPowerUser: boolean;
  getMaintenanceLocation: (vehicleId: string) => string | null;
  editingOdometerId: string | null;
  onStartOdometerEdit: (vehicle: Vehicle) => void;
  onCancelOdometerEdit: () => void;
  onOdometerChange: (value: number) => void;
  onUpdateOdometer: (id: string) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
  onViewDetail: (vehicle: Vehicle) => void;
}

export const VehiclesTable: React.FC<VehiclesTableProps> = ({
  vehicles,
  isPowerUser,
  getMaintenanceLocation,
  editingOdometerId,
  onStartOdometerEdit,
  onCancelOdometerEdit,
  onOdometerChange,
  onUpdateOdometer,
  onUpdateStatus,
  onEdit,
  onDelete,
  onViewDetail,
}) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Vehículo</TH>
          <TH>Patente / Placa</TH>
          <TH>Tipo / Año</TH>
          <TH className="text-right">Capacidad Carga</TH>
          <TH className="text-right">Kilometraje (km)</TH>
          <TH className="text-center">Estado</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {vehicles.length === 0 ? (
          <EmptyState message="No se encontraron vehículos registrados." colSpan={7} />
        ) : (
          vehicles.map((v) => (
            <TR key={v.id}>
              <TD className="font-semibold text-[var(--text-primary)]">
                <button
                  onClick={() => onViewDetail(v)}
                  className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline text-left bg-transparent border-none p-0 cursor-pointer focus:outline-none transition-colors"
                >
                  {v.brand} {v.model}
                </button>
              </TD>
              <TD className="font-mono text-[var(--accent)] font-medium">{v.plate}</TD>
              <TD className="text-[var(--text-muted)]">{v.type} ({v.year})</TD>
              <TD className="text-right font-mono font-medium">
                {(v.capacityKg / 1000).toFixed(1)}t
              </TD>
              <TD className="text-right font-mono">
                {editingOdometerId === v.id ? (
                  <div className="flex items-center justify-end gap-1.5">
                    <input
                      type="number"
                      defaultValue={v.odometerKm}
                      onChange={(e) => onOdometerChange(Number(e.target.value))}
                      className="w-20 px-2 py-1 rounded text-right text-sm focus:outline-none focus:border-[var(--accent)] bg-[var(--bg-page)] border border-[var(--border-base)] text-[var(--text-primary)]"
                    />
                    <button
                      onClick={() => onUpdateOdometer(v.id)}
                      className="p-1 text-[var(--success)] hover:text-[var(--success)] hover:bg-[var(--success-subtle)] rounded font-bold text-xs cursor-pointer"
                    >
                      OK
                    </button>
                    <button
                      onClick={onCancelOdometerEdit}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-secondary)] text-xs cursor-pointer"
                    >
                      X
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-1.5">
                    <span>{v.odometerKm.toLocaleString()} km</span>
                    {isPowerUser && (
                      <button
                        onClick={() => onStartOdometerEdit(v)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </TD>
              <TD className="text-center">
                <Badge variant={vehicleStatusVariant(v.status)}>
                  {vehicleStatusLabel(v.status)}
                </Badge>
                {v.branch && (
                  <div className="text-xs text-[var(--accent)] mt-1">{v.branch}</div>
                )}
                {v.status === 'MAINTENANCE' && getMaintenanceLocation(v.id) && (
                  <div className="text-xs text-[var(--warning)] mt-1">Taller: {getMaintenanceLocation(v.id)}</div>
                )}
              </TD>
              <TD className="text-right">
                <div className="flex items-center justify-end gap-2.5">
                  <Button variant="outline" size="sm" onClick={() => onViewDetail(v)} title="Ver Ficha y Historial">
                    <Eye className="h-3.5 w-3.5" />
                  </Button>

                  {isPowerUser && (
                    <select
                      value={v.status}
                      onChange={(e) => onUpdateStatus(v.id, e.target.value)}
                      className="h-7 px-2 rounded border text-xs bg-[var(--bg-page)] border-[var(--border-base)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
                    >
                      <option value="AVAILABLE">Disponible</option>
                      <option value="IN_ROUTE">En Ruta</option>
                      <option value="MAINTENANCE">Mantenimiento</option>
                      <option value="OUT_OF_SERVICE">Fuera de Servicio</option>
                      <option value="ACTIVE">En Ruta (Legacy)</option>
                    </select>
                  )}
                  {isPowerUser && (
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => onEdit(v)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => onDelete(v)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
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