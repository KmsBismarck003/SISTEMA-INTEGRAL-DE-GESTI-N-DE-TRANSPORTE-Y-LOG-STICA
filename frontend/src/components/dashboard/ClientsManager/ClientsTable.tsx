import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, EmptyState } from '../../ui';
import { Edit2, Trash2, History } from 'lucide-react';
import type { Client } from '../../../types';

interface ClientsTableProps {
  clients: Client[];
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  onHistory: (client: Client) => void;
}

export const ClientsTable: React.FC<ClientsTableProps> = ({ clients, onEdit, onDelete, onHistory }) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Cliente / Empresa</TH>
          <TH>Documento (RFC/NIT)</TH>
          <TH>Contacto</TH>
          <TH>Contacto Digital</TH>
          <TH>Dirección de Entrega</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {clients.length === 0 ? (
          <EmptyState message="No se encontraron clientes registrados en el sistema." colSpan={6} />
        ) : (
          clients.map((c) => (
            <TR key={c.id}>
              <TD className="font-bold text-slate-100">{c.name}</TD>
              <TD className="font-mono text-indigo-400 text-xxs font-semibold">{c.documentId}</TD>
              <TD className="text-slate-300">{c.contactName}</TD>
              <TD>
                <div className="text-slate-200 text-xs">{c.email}</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">{c.phone}</div>
              </TD>
              <TD className="truncate max-w-[200px]" title={c.address ? `${c.address.street}, ${c.address.city}, ${c.address.state} CP ${c.address.zipCode}` : ''}>
                {c.address ? `${c.address.street}, ${c.address.city}` : 'Sin dirección'}
              </TD>
              <TD className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onHistory(c)} title="Ver historial de servicios y entregas">
                    <History className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => onEdit(c)}>
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => onDelete(c)}>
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