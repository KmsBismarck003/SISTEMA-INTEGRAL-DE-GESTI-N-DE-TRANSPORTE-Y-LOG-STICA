import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useDeliveries } from '../../../hooks/useDeliveries';
import { isPowerUserRole } from '../../../utils';
import { Button, Input, Select, Card, Alert, PhotoViewerModal, Pagination } from '../../ui';
import { Compass, Plus, Search } from 'lucide-react';
import { DeliveriesTable } from './DeliveriesTable';
import { DeliveryFormModal } from './DeliveryFormModal';
import { IncidentReportModal } from './IncidentReportModal';
import { LogbookModal } from './LogbookModal';
import { IncidentsListModal } from './IncidentsListModal';
import { TimelineModal } from './TimelineModal';
import type { Delivery, TimelineEvent } from '../../../types';

export const DeliveriesManager: React.FC = () => {
  const { user } = useAuth();
  const isPowerUser = isPowerUserRole(user?.role);

  const {
    filteredDeliveries,
    clients,
    routes,
    vehicles,
    operators,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    getClientName,
    getRouteName,
    getVehiclePlate,
    getOperatorName,
    createDelivery,
    updateStatus,
    updateStatusWithIncident,
    fetchTimeline,
  } = useDeliveries();

  // Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Incident reporting modal
  const [reportingIncidentId, setReportingIncidentId] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState('ENTREGADO');

  // Logbook and details viewing
  const [selectedLogbookDelivery, setSelectedLogbookDelivery] = useState<Delivery | null>(null);
  const [selectedIncidentDetailsDelivery, setSelectedIncidentDetailsDelivery] = useState<Delivery | null>(null);
  const [viewingPhotoUrl, setViewingPhotoUrl] = useState<string | null>(null);

  // Timeline viewing
  const [timelineDelivery, setTimelineDelivery] = useState<Delivery | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, startDate, endDate]);

  const totalItems = filteredDeliveries.length;
  const paginatedDeliveries = filteredDeliveries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const openTimeline = async (d: Delivery) => {
    setTimelineDelivery(d);
    setTimelineEvents([]);
    setTimelineLoading(true);
    try {
      const events = await fetchTimeline(d.id);
      setTimelineEvents(events);
    } catch (err) {
      console.error(err);
      alert('Error al obtener el historial del despacho.');
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleUpdateStatusSimple = async (id: string, status: string) => {
    try {
      await updateStatus(id, status);
    } catch (err) {
      console.error(err);
      alert('Error al actualizar el estado del despacho');
    }
  };

  const handleOpenIncidentReporting = (id: string, status: string) => {
    setReportingIncidentId(id);
    setTargetStatus(status);
  };

  const handleSubmitStatusWithIncident = async (incidentText: string) => {
    if (!reportingIncidentId) return;
    setSubmitting(true);
    try {
      await updateStatusWithIncident(reportingIncidentId, targetStatus, incidentText);
      setReportingIncidentId(null);
    } catch (err) {
      console.error(err);
      alert('Error al actualizar despacho con incidencia');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-md font-bold text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <Compass className="h-5 w-5 text-indigo-400" />
            Despachos y Seguimiento de Rutas
          </h3>
          <p className="text-xxs text-slate-400">
            Planifique despachos, asigne flota y choferes, y registre los eventos de la ruta conforme a su estado.
          </p>
        </div>

        {isPowerUser && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Planificar Despacho
          </Button>
        )}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Filters */}
      <Card className="py-4">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              placeholder="Buscar por código de despacho o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              label="Estado del Despacho"
            >
              <option value="ALL">Todos los Estados</option>
              <option value="PENDING">Pendientes</option>
              <option value="EN_RUTA">En Ruta (Tránsito)</option>
              <option value="ENTREGADO">Entregados</option>
              <option value="RETORNANDO">Retornando</option>
              <option value="COMPLETADO">Concluidos</option>
              <option value="CANCELADO">Cancelados (Incidencias)</option>
              <option value="REBOTADO">Rebotados (Rechazos)</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/40 pt-4">
            <Input
              label="Desde la Fecha"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <Input
              label="Hasta la Fecha"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-650 border-t-transparent"></div>
        </div>
      ) : (
        <>
          <DeliveriesTable
            deliveries={paginatedDeliveries}
            isPowerUser={isPowerUser}
            getClientName={getClientName}
            getRouteName={getRouteName}
            getVehiclePlate={getVehiclePlate}
            getOperatorName={getOperatorName}
            onOpenTimeline={openTimeline}
            onUpdateStatus={handleUpdateStatusSimple}
            onOpenIncidentReporting={handleOpenIncidentReporting}
            onOpenLogbook={setSelectedLogbookDelivery}
            onOpenIncidents={setSelectedIncidentDetailsDelivery}
          />
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* Plan Despacho Modal */}
      <DeliveryFormModal
        isOpen={isModalOpen}
        clients={clients}
        routes={routes}
        vehicles={vehicles}
        operators={operators}
        createDelivery={createDelivery}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Incident Reporting Modal */}
      <IncidentReportModal
        isOpen={reportingIncidentId !== null}
        submitting={submitting}
        onConfirm={handleSubmitStatusWithIncident}
        onClose={() => setReportingIncidentId(null)}
      />

      {/* Logbook Viewer Modal */}
      <LogbookModal
        delivery={selectedLogbookDelivery}
        getOperatorName={getOperatorName}
        onClose={() => setSelectedLogbookDelivery(null)}
        onOpenPhoto={setViewingPhotoUrl}
      />

      {/* Incidents List Modal */}
      <IncidentsListModal
        delivery={selectedIncidentDetailsDelivery}
        onClose={() => setSelectedIncidentDetailsDelivery(null)}
        onOpenPhoto={setViewingPhotoUrl}
      />

      {/* Photo Viewer Modal */}
      <PhotoViewerModal
        isOpen={viewingPhotoUrl !== null}
        photoUrl={viewingPhotoUrl}
        onClose={() => setViewingPhotoUrl(null)}
      />

      {/* Timeline Modal */}
      <TimelineModal
        delivery={timelineDelivery}
        events={timelineEvents}
        loading={timelineLoading}
        onClose={() => setTimelineDelivery(null)}
      />
    </div>
  );
};
export default DeliveriesManager;