import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useFuelRecords } from '../../../hooks/useFuelRecords';
import { PageHeader, Button, Card, CardContent, Input, Alert, LoadingBlock, ConfirmModal, TabButton, PhotoViewerModal, Pagination } from '../../ui';
import { isPowerUserRole } from '../../../utils';
import { Fuel, Plus, ShieldAlert } from 'lucide-react';
import VehicleFuelDiagnostics from '../../charts/VehicleFuelDiagnostics';
import { FuelTable } from './FuelTable';
import { FuelFormModal } from './FuelFormModal';
import { RejectFuelModal } from './RejectFuelModal';
import type { FuelRecord } from '../../../types';

export const FuelManager: React.FC = () => {
  const { user } = useAuth();
  const isAdminOrSupervisor = isPowerUserRole(user?.role);

  const {
    vehicles,
    loading,
    error,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    filteredRecords,
    totalCost,
    totalLiters,
    averageEfficiency,
    getVehicleLabel,
    createRecord,
    approveRecord,
    rejectRecord,
    removeRecord,
  } = useFuelRecords();

  const [subTab, setSubTab] = useState<'history' | 'diagnostics'>('history');

  // Modal / Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Verification & Evidence States
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [recordToReject, setRecordToReject] = useState<FuelRecord | null>(null);
  const [viewingPhotoUrl, setViewingPhotoUrl] = useState<string | null>(null);

  // Deletion
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<FuelRecord | null>(null);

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

  const handleApprove = async (id: string) => {
    setSubmitting(true);
    try {
      await approveRecord(id);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al aprobar el registro de combustible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (reason: string) => {
    if (!recordToReject || !reason.trim()) return;
    setSubmitting(true);
    try {
      await rejectRecord(recordToReject.id, reason);
      setRejectionModalOpen(false);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al rechazar el registro de combustible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!recordToDelete) return;
    setSubmitting(true);
    try {
      await removeRecord(recordToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al borrar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Consumo de Combustible"
        description="Bitácora de recargas de combustible, cálculo de eficiencia (km/L) e historial de costos."
        icon={<Fuel className="h-5 w-5 text-indigo-400" />}
        action={
          subTab === 'history' && (
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" />
              Registrar Recarga
            </Button>
          )
        }
      />

      <div className="flex gap-1.5 border-b border-[var(--border-subtle)] pb-3">
        <TabButton active={subTab === 'history'} onClick={() => setSubTab('history')}>
          <span className="flex items-center gap-1.5"><Fuel className="h-3.5 w-3.5" />Bitácora de Cargas</span>
        </TabButton>
        {isAdminOrSupervisor && (
          <TabButton active={subTab === 'diagnostics'} onClick={() => setSubTab('diagnostics')}>
            <span className="flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5" />Diagnóstico ML</span>
          </TabButton>
        )}
      </div>

      {subTab === 'diagnostics' && isAdminOrSupervisor ? (
        <div className="animate-fadeIn">
          <VehicleFuelDiagnostics />
        </div>
      ) : (
        <>
          {error && <Alert variant="error">{error}</Alert>}

          <Card>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input label="Desde" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="Hasta" type="date" value={endDate}   onChange={(e) => setEndDate(e.target.value)} />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Costo Acumulado', value: `$${totalCost.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`, sub: 'Suma de todas las recargas', color: 'text-[var(--text-primary)]' },
              { label: 'Volumen Abastecido', value: `${totalLiters.toLocaleString('es-MX', { maximumFractionDigits: 1 })} L`, sub: 'Volumen cargado por la flota', color: 'text-[var(--text-primary)]' },
              { label: 'Rendimiento Promedio', value: `${averageEfficiency.toFixed(2)} km/L`, sub: 'Eficiencia media ponderada', color: 'text-[var(--success)]' },
            ].map(({ label, value, sub, color }) => (
              <Card key={label}>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wide">{label}</p>
                  <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {loading ? (
            <LoadingBlock />
          ) : (
            <>
              <FuelTable
                records={paginatedRecords}
                getVehicleLabel={getVehicleLabel}
                isAdminOrSupervisor={isAdminOrSupervisor}
                submitting={submitting}
                onApprove={handleApprove}
                onOpenReject={(r) => {
                  setRecordToReject(r);
                  setRejectionModalOpen(true);
                }}
                onDelete={(r) => {
                  setRecordToDelete(r);
                  setIsDeleteOpen(true);
                }}
                onViewPhoto={(url) => setViewingPhotoUrl(url)}
              />
              <Pagination
                currentPage={currentPage}
                totalItems={totalItems}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            </>
          )}

          {/* Create Refuel Modal */}
          <FuelFormModal
            isOpen={isModalOpen}
            vehicles={vehicles}
            createRecord={createRecord}
            onClose={() => setIsModalOpen(false)}
          />

          {/* Delete Record Confirmation */}
          <ConfirmModal
            isOpen={isDeleteOpen}
            onClose={() => setIsDeleteOpen(false)}
            onConfirm={handleDelete}
            title="Eliminar Registro de Combustible"
            message="¿Está seguro de que desea eliminar permanentemente este registro de recarga? Esto no revertirá la lectura del odómetro del vehículo en su ficha principal."
            confirmText="Eliminar"
            isDanger
            isLoading={submitting}
          />

          {/* Reject Fuel Record Modal */}
          <RejectFuelModal
            isOpen={rejectionModalOpen}
            submitting={submitting}
            onConfirm={handleReject}
            onClose={() => setRejectionModalOpen(false)}
          />

          {/* View Evidence Photo Modal */}
          <PhotoViewerModal
            isOpen={viewingPhotoUrl !== null}
            photoUrl={viewingPhotoUrl}
            onClose={() => setViewingPhotoUrl(null)}
          />
        </>
      )}
    </div>
  );
};
export default FuelManager;