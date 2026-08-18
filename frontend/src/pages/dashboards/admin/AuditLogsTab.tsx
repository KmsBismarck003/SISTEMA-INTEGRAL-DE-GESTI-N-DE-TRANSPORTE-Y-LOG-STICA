import React, { useState, useEffect } from 'react';
import { useAuditLogs } from '../../../hooks/useAuditLogs';
import { auditActionVariant } from '../../../utils';
import { Card, CardContent } from '../../../components/ui/Card';
import { Table, THead, TBody, TR, TH, TD } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Alert } from '../../../components/ui/Alert';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Pagination } from '../../../components/ui/Pagination';
import { Search } from 'lucide-react';

export const AuditLogsTab: React.FC = () => {
  const { filteredLogs, loading, error, search, setSearch, entityFilter, setEntityFilter } = useAuditLogs();

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, entityFilter]);

  const totalItems = filteredLogs.length;
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Bitácora de Auditoría</h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Registro inmutable de seguridad y control operacional.</p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="Buscar por usuario o acción"
            placeholder="Ej: admin..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
          <Select
            label="Filtrar por Entidad"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
          >
            <option value="ALL">Todas las Entidades</option>
            <option value="VEHICLE">Vehículos</option>
            <option value="OPERATOR">Operadores</option>
            <option value="DELIVERY">Entregas</option>
            <option value="ROUTE">Rutas</option>
            <option value="CLIENT">Clientes</option>
            <option value="MAINTENANCE_RECORD">Mantenimientos</option>
            <option value="FUEL_LOG">Combustible</option>
            <option value="USER">Usuarios</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingBlock />
      ) : (
        <Card>
          <Table>
            <THead>
              <TR>
                <TH>Fecha y Hora</TH>
                <TH>Usuario</TH>
                <TH>Acción</TH>
                <TH>Entidad</TH>
                <TH>ID Relacionado</TH>
                <TH>Detalles</TH>
              </TR>
            </THead>
            <TBody>
              {paginatedLogs.length === 0 ? (
                <TR>
                  <TD colSpan={6} className="text-center text-[var(--text-muted)] py-10">
                    No se encontraron registros de auditoría.
                  </TD>
                </TR>
              ) : (
                paginatedLogs.map((l) => (
                  <TR key={l.id}>
                    <TD className="font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(l.timestamp).toLocaleString()}
                    </TD>
                    <TD className="font-semibold text-[var(--text-primary)]">{l.username}</TD>
                    <TD>
                      <Badge variant={auditActionVariant(l.action)}>{l.action}</Badge>
                    </TD>
                    <TD className="text-[var(--text-secondary)]">{l.entityName}</TD>
                    <TD className="font-mono text-xs text-[var(--text-muted)] truncate max-w-[120px]">
                      {l.entityId || 'N/A'}
                    </TD>
                    <TD className="text-[var(--text-secondary)] max-w-sm leading-relaxed whitespace-pre-wrap">
                      {l.changeDetails}
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </Card>
      )}
    </div>
  );
};
export default AuditLogsTab;