import React from 'react';
import { Card, Table, THead, TBody, TR, TH, TD, Button, Badge, EmptyState } from '../../ui';
import { operatorStatusLabel, operatorStatusVariant, isLicenseExpired } from '../../../utils';
import { Calendar, Edit3, Trash2 } from 'lucide-react';
import type { Operator } from '../../../types';

interface OperatorsTableProps {
  operators: Operator[];
  isPowerUser: boolean;
  onUpdateStatus: (id: string, status: string) => void;
  onEdit: (operator: Operator) => void;
  onDelete: (operator: Operator) => void;
}

export const OperatorsTable: React.FC<OperatorsTableProps> = ({
  operators,
  isPowerUser,
  onUpdateStatus,
  onEdit,
  onDelete,
}) => (
  <Card>
    <Table>
      <THead>
        <TR>
          <TH>Operador</TH>
          <TH>Identificación (ID)</TH>
          <TH>Licencia de Conducir</TH>
          <TH>Vencimiento de Licencia</TH>
          <TH>Contacto</TH>
          <TH className="text-center">Estado</TH>
          <TH className="text-right">Acciones</TH>
        </TR>
      </THead>
      <TBody>
        {operators.length === 0 ? (
          <EmptyState message="No se encontraron operadores registrados." colSpan={7} />
        ) : (
          operators.map((o) => {
            const expired = isLicenseExpired(o.licenseExpiry);
            return (
              <TR key={o.id}>
                <TD className="font-bold text-slate-100 flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-slate-950 flex items-center justify-center text-xxs font-bold text-indigo-400 border border-slate-800">
                    {o.name.charAt(0)}
                  </div>
                  <div>
                    <span>{o.name}</span>
                    {o.branch && (
                      <div className="text-[10px] text-indigo-400 font-semibold">{o.branch}</div>
                    )}
                  </div>
                </TD>
                <TD className="font-mono text-slate-400">{o.documentId}</TD>
                <TD className="font-semibold text-slate-350">
                  <div>{o.licenseNumber}</div>
                  {o.licenseType && (
                    <div className="text-[10px] text-slate-500 font-normal">{o.licenseType}</div>
                  )}
                </TD>
                <TD>
                  <div className="flex items-center gap-1.5">
                    <Calendar className={`h-3.5 w-3.5 ${expired ? 'text-rose-400' : 'text-slate-500'}`} />
                    <span className={expired ? 'text-rose-400 font-semibold' : ''}>
                      {new Date(o.licenseExpiry).toLocaleDateString()}
                    </span>
                    {expired && (
                      <Badge variant="danger" className="text-[8px] px-1 py-0">
                        Vencida
                      </Badge>
                    )}
                  </div>
                </TD>
                <TD className="text-slate-400 font-sans">
                  <div>{o.email}</div>
                  <div className="text-[10px] text-slate-500">{o.phone}</div>
                </TD>
                <TD className="text-center">
                  <Badge variant={operatorStatusVariant(o.status)}>
                    {operatorStatusLabel(o.status)}
                  </Badge>
                </TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-3">
                    {isPowerUser && (
                      <select
                        value={o.status}
                        onChange={(e) => onUpdateStatus(o.id, e.target.value)}
                        className="px-2 py-1 bg-slate-950 border border-slate-855 rounded text-[10px] text-slate-300 focus:outline-none"
                      >
                        <option value="AVAILABLE">Disponible</option>
                        <option value="SUSPENDED">Suspendido</option>
                        <option value="ACTIVE">En Ruta</option>
                      </select>
                    )}
                    {isPowerUser && (
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => onEdit(o)}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => onDelete(o)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                </TD>
              </TR>
            );
          })
        )}
      </TBody>
    </Table>
  </Card>
);