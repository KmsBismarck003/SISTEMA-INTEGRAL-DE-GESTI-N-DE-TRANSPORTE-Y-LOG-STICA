import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, EmptyState } from '../../ui';
import { Edit2, Trash2 } from 'lucide-react';
import type { Route } from '../../../types';

interface RoutesTableProps {
  routes: Route[];
  onEdit: (route: Route) => void;
  onDelete: (route: Route) => void;
}

export const RoutesTable: React.FC<RoutesTableProps> = ({ routes, onEdit, onDelete }) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Nombre Identificador</TH>
          <TH>Origen</TH>
          <TH>Destino</TH>
          <TH>Distancia (KM)</TH>
          <TH>Duración Promedio</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {routes.length === 0 ? (
          <EmptyState message="No se encontraron rutas registradas en el sistema." colSpan={6} />
        ) : (
          routes.map((r) => (
            <TR key={r.id}>
              <TD className="font-bold text-slate-100">{r.name}</TD>
              <TD>{r.origin}</TD>
              <TD>{r.destination}</TD>
              <TD className="font-mono">{r.distanceKm} km</TD>
              <TD className="font-mono">{r.estimatedDurationMin} minutos</TD>
              <TD className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(r)}>
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => onDelete(r)}>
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