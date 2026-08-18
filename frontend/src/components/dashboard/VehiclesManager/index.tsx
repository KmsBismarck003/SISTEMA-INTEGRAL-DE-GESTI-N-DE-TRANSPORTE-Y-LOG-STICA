import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useVehicles } from '../../../hooks/useVehicles';
import { PageHeader, Button, Input, Select, Card, CardContent, Alert, ConfirmModal, LoadingBlock, Pagination } from '../../ui';
import { isPowerUserRole } from '../../../utils';
import { Truck, Plus, Search } from 'lucide-react';
import { VehiclesTable } from './VehiclesTable';
import { VehicleFormModal } from './VehicleFormModal';
import { VehicleDetailModal } from './VehicleDetailModal';
import type { Vehicle } from '../../../types';

export const VehiclesManager: React.FC = () => {
  const { user } = useAuth();
  const {
    filteredVehicles,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createVehicle,
    updateVehicle,
    updateStatus,
    updateOdometer,
    removeVehicle,
    getMaintenanceLocation,
  } = useVehicles();

  const isPowerUser = isPowerUserRole(user?.role);

  // Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Detail Modal States
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);

  // Odometer editing states
  const [editingOdometerId, setEditingOdometerId] = useState<string | null>(null);
  const [newOdometerVal, setNewOdometerVal] = useState<number>(0);

  // Deletion Confirm Modal
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const totalItems = filteredVehicles.length;
  const paginatedVehicles = filteredVehicles.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenCreate = () => {
    setIsEdit(false);
    setSelectedVehicle(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: Vehicle) => {
    setIsEdit(true);
    setSelectedVehicle(v);
    setIsModalOpen(true);
  };

  const handleOpenDetail = (v: Vehicle) => {
    setDetailVehicle(v);
    setIsDetailOpen(true);
  };

  const handleUpdateOdometer = async (id: string) => {
    if (newOdometerVal <= 0) return;
    try {
      await updateOdometer(id, newOdometerVal);
      setEditingOdometerId(null);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al actualizar el odómetro.');
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateStatus(id, status);
    } catch (err) {
      console.error(err);
      alert('Error al actualizar el estado del vehículo');
    }
  };

  const handleOpenDelete = (v: Vehicle) => {
    setVehicleToDelete(v);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!vehicleToDelete) return;
    setDeleting(true);
    try {
      await removeVehicle(vehicleToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al dar de baja el vehículo.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Flota de Vehículos Logísticos"
        description="Monitorea disponibilidad, kilometraje y capacidad de carga."
        icon={<Truck className="h-5 w-5 text-indigo-400" />}
        action={
          isPowerUser && (
            <Button variant="primary" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 mr-1.5" />
              Registrar Vehículo
            </Button>
          )
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            placeholder="Buscar por placa, marca o modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Estado del Vehículo"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="AVAILABLE">Disponible</option>
            <option value="IN_ROUTE">En Ruta</option>
            <option value="MAINTENANCE">En Mantenimiento</option>
            <option value="OUT_OF_SERVICE">Fuera de Servicio</option>
          </Select>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <VehiclesTable
            vehicles={paginatedVehicles}
            isPowerUser={isPowerUser}
            getMaintenanceLocation={getMaintenanceLocation}
            editingOdometerId={editingOdometerId}
            onStartOdometerEdit={(v) => {
              setEditingOdometerId(v.id);
              setNewOdometerVal(v.odometerKm);
            }}
            onCancelOdometerEdit={() => setEditingOdometerId(null)}
            onOdometerChange={setNewOdometerVal}
            onUpdateOdometer={handleUpdateOdometer}
            onUpdateStatus={handleUpdateStatus}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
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

      {/* Create/Edit Modal */}
      <VehicleFormModal
        isOpen={isModalOpen}
        isEdit={isEdit}
        vehicle={selectedVehicle}
        createVehicle={createVehicle}
        updateVehicle={updateVehicle}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Detail Modal */}
      <VehicleDetailModal
        isOpen={isDetailOpen}
        vehicle={detailVehicle}
        onClose={() => setIsDetailOpen(false)}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Dar de Baja Vehículo"
        message={`¿Está seguro de que desea eliminar de la flota el vehículo con placas "${vehicleToDelete?.plate}"? Ya no podrá ser asignado a ninguna entrega activa.`}
        confirmText="Dar de Baja"
        isDanger
        isLoading={deleting}
      />
    </div>
  );
};
export default VehiclesManager;