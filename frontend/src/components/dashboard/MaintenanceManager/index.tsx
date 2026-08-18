import React, { useState, useEffect } from 'react';
import { useMaintenanceRecords } from '../../../hooks/useMaintenanceRecords';
import { PageHeader, Button, Card, Alert, ConfirmModal, LoadingBlock, DateRangeFilter, Pagination } from '../../ui';
import { Wrench, Plus, AlertTriangle } from 'lucide-react';
import { MaintenanceTable } from './MaintenanceTable';
import { MaintenanceFormModal } from './MaintenanceFormModal';
import { MaintenanceDetailModal } from './MaintenanceDetailModal';
import type { MaintenanceRecord } from '../../../types';

export const MaintenanceManager: React.FC = () => {
  const {
    vehicles,
    loading,
    error,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    filteredRecords,
    overdueRecords,
    getVehicleLabel,
    createRecord,
    completeRecord,
    removeRecord,
  } = useMaintenanceRecords();

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Detail / Complete Modal States
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MaintenanceRecord | null>(null);

  // Deletion
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<MaintenanceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate]);

  const totalItems = filteredRecords.length;
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenDetail = (r: MaintenanceRecord) => {
    setSelectedRecord(r);
    setIsDetailOpen(true);
  };

  const handleCompleteMaintenance = async (id: string, notes?: string) => {
    try {
      await completeRecord(id, notes);
    } catch (err) {
      console.error(err);
      alert('Error al completar el mantenimiento.');
    }
  };

  const handleDelete = async () => {
    if (!recordToDelete) return;
    setDeleting(true);
    try {
      await removeRecord(recordToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al borrar el registro de mantenimiento.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Servicios de Mantenimiento"
        description="Agenda preventivos, registra correctivos y cambia el estado operacional de tu flota."
        icon={<Wrench className="h-5 w-5 text-indigo-400" />}
        action={
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Agendar Mantenimiento
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Date Range Filters */}
      <Card className="py-4">
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
        />
      </Card>

      {/* Proactive alerts panel */}
      {overdueRecords.length > 0 && (
        <Alert variant="warning">
          <div className="flex flex-col gap-1">
            <span className="font-bold uppercase tracking-wider text-[10px] text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Alerta de Mantenimientos Vencidos ({overdueRecords.length})
            </span>
            <span className="text-[11px] text-slate-300">
              Los siguientes vehículos superaron su fecha límite de mantenimiento programado y siguen marcados como pendientes:
            </span>
            <div className="mt-1.5 space-y-1">
              {overdueRecords.map((r) => (
                <div
                  key={r.id}
                  onClick={() => handleOpenDetail(r)}
                  className="text-xxs font-semibold bg-slate-950/30 px-2 py-1 rounded border border-amber-500/10 flex justify-between items-center hover:bg-slate-900 cursor-pointer transition"
                >
                  <span>{getVehicleLabel(r.vehicleId)} - {r.description}</span>
                  <span className="text-amber-400">Vencimiento: {new Date(r.nextMaintenanceDate).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        </Alert>
      )}

      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <MaintenanceTable
            records={paginatedRecords}
            getVehicleLabel={getVehicleLabel}
            onComplete={handleOpenDetail}
            onDelete={(r) => {
              setRecordToDelete(r);
              setIsDeleteOpen(true);
            }}
            onViewDetail={handleOpenDetail}
          />
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* Schedule Modal */}
      <MaintenanceFormModal
        isOpen={isModalOpen}
        vehicles={vehicles}
        createRecord={createRecord}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Detail & Completion Modal */}
      <MaintenanceDetailModal
        isOpen={isDetailOpen}
        record={selectedRecord}
        vehicles={vehicles}
        onClose={() => setIsDetailOpen(false)}
        onComplete={handleCompleteMaintenance}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Eliminar Registro de Mantenimiento"
        message="¿Está seguro de que desea eliminar permanentemente este registro de mantenimiento de la bitácora?"
        confirmText="Eliminar"
        isDanger
        isLoading={deleting}
      />
    </div>
  );
};
export default MaintenanceManager;