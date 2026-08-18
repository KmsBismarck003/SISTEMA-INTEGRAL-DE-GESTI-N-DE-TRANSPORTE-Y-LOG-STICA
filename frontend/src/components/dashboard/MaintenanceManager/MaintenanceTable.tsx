import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, Badge, EmptyState } from '../../ui';
import { maintenanceStatusLabel, maintenanceStatusVariant, maintenanceTypeLabel, maintenanceTypeVariant } from '../../../utils';
import { Check, Trash2, Eye } from 'lucide-react';
import type { MaintenanceRecord } from '../../../types';

interface MaintenanceTableProps {
  records: MaintenanceRecord[];
  getVehicleLabel: (vehicleId: string) => string;
  onComplete: (record: MaintenanceRecord) => void;
  onDelete: (record: MaintenanceRecord) => void;
  onViewDetail: (record: MaintenanceRecord) => void;
}

export const MaintenanceTable: React.FC<MaintenanceTableProps> = ({
  records,
  getVehicleLabel,
  onComplete,
  onDelete,
  onViewDetail,
}) => {
  const now = new Date();

  return (
    <Card>
      <Table>
        <THead>
          <TR>
            <TH>Vehículo</TH>
            <TH>Tipo</TH>
            <TH>Programado/Ejecución</TH>
            <TH>Descripción</TH>
            <TH>Taller / Ubicación</TH>
            <TH>Costo Estimado/Real</TH>
            <TH>Próxima Fecha</TH>
            <TH>Estado</TH>
            <TH className="text-right">Acciones</TH>
          </TR>
        </THead>
        <TBody>
          {records.length === 0 ? (
            <EmptyState message="No se han agendado mantenimientos en la flota." colSpan={9} />
          ) : (
            records.map((r) => (
              <TR key={r.id}>
                <TD className="font-bold text-slate-100">{getVehicleLabel(r.vehicleId)}</TD>
                <TD>
                  <Badge variant={maintenanceTypeVariant(r.type)}>
                    {maintenanceTypeLabel(r.type)}
                  </Badge>
                </TD>
                <TD className="font-mono text-[10px]">
                  {new Date(r.date).toLocaleDateString()}
                </TD>
                <TD className="max-w-[150px] truncate">{r.description}</TD>
                <TD className="font-semibold text-slate-200">{r.provider}</TD>
                <TD className="font-mono text-emerald-400 font-bold">${r.cost.toFixed(2)}</TD>
                <TD className={`font-mono text-[10px] font-semibold ${
                  r.status === 'SCHEDULED' && new Date(r.nextMaintenanceDate) < now
                    ? 'text-rose-450'
                    : 'text-slate-400'
                }`}>
                  {new Date(r.nextMaintenanceDate).toLocaleDateString()}
                </TD>
                <TD>
                  <Badge variant={maintenanceStatusVariant(r.status)}>
                    {maintenanceStatusLabel(r.status)}
                  </Badge>
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => onViewDetail(r)} title="Ver Detalle y Unidad">
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    {r.status === 'SCHEDULED' && (
                      <Button variant="success" size="sm" onClick={() => onComplete(r)} title="Finalizar Mantenimiento">
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button variant="danger" size="sm" onClick={() => onDelete(r)} title="Eliminar Registro">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TD>
              </TR>
            ))
          )}
        </TBody>
      </Table>
    </Card>
  );
};