import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, EmptyState } from '../../ui';
import { Edit2, Trash2, Eye } from 'lucide-react';
import type { Plant } from '../../../types';

interface PlantsTableProps {
  plants: Plant[];
  onEdit: (plant: Plant) => void;
  onDelete: (plant: Plant) => void;
  onDetails: (plant: Plant) => void;
}

export const PlantsTable: React.FC<PlantsTableProps> = ({ plants, onEdit, onDelete, onDetails }) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Planta / Establecimiento</TH>
          <TH>Código</TH>
          <TH>Ciudad</TH>
          <TH>Estado / Región</TH>
          <TH>Dirección Completa</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {plants.length === 0 ? (
          <EmptyState message="No se encontraron plantas logísticas registradas." colSpan={6} />
        ) : (
          plants.map((p) => (
            <TR key={p.id}>
              <TD className="font-bold text-slate-100">{p.name}</TD>
              <TD className="font-mono text-emerald-400 text-xxs font-semibold">{p.code}</TD>
              <TD className="text-slate-300">{p.city}</TD>
              <TD className="text-slate-300">{p.state}</TD>
              <TD className="truncate max-w-[250px]" title={p.address}>
                {p.address}
              </TD>
              <TD className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onDetails(p)} title="Ver Detalles e Inventario">
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => onEdit(p)} title="Editar Planta">
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => onDelete(p)} title="Desactivar Planta">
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
