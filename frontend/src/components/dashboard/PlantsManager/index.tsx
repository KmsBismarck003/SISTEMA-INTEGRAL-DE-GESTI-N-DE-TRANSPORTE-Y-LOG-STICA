import React, { useState, useEffect } from 'react';
import { usePlants } from '../../../hooks/usePlants';
import { PageHeader, Button, Input, Card, Alert, ConfirmModal, LoadingBlock, Pagination } from '../../ui';
import { Search, Plus, Factory } from 'lucide-react';
import { PlantsTable } from './PlantsTable';
import { PlantFormModal } from './PlantFormModal';
import { PlantDetailsModal } from './PlantDetailsModal';
import type { Plant } from '../../../types';

export const PlantsManager: React.FC = () => {
  const {
    filteredPlants,
    loading,
    error,
    search,
    setSearch,
    createPlant,
    updatePlant,
    removePlant,
  } = usePlants();

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);

  // Deletion state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [plantToDelete, setPlantToDelete] = useState<Plant | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Details modal state
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [plantForDetails, setPlantForDetails] = useState<Plant | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalItems = filteredPlants.length;
  const paginatedPlants = filteredPlants.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenCreate = () => {
    setIsEdit(false);
    setSelectedPlant(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (plant: Plant) => {
    setIsEdit(true);
    setSelectedPlant(plant);
    setIsModalOpen(true);
  };

  const handleOpenDelete = (plant: Plant) => {
    setPlantToDelete(plant);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!plantToDelete) return;
    setDeleting(true);
    try {
      await removePlant(plantToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al desactivar la planta logística.');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenDetails = (plant: Plant) => {
    setPlantForDetails(plant);
    setIsDetailsOpen(true);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <PageHeader
        title="Administración de Plantas Logísticas"
        description="Gestiona los centros logísticos del sistema para agrupar operarios, vehículos y supervisores."
        icon={<Factory className="h-5 w-5 text-emerald-400" />}
        action={
          <Button variant="primary" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-1.5" />
            Registrar Planta
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Filters */}
      <Card className="py-4">
        <Input
          placeholder="Buscar plantas por nombre, código o dirección..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="h-4 w-4" />}
        />
      </Card>

      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <PlantsTable
            plants={paginatedPlants}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            onDetails={handleOpenDetails}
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
      <PlantFormModal
        isOpen={isModalOpen}
        isEdit={isEdit}
        plant={selectedPlant}
        createPlant={createPlant}
        updatePlant={updatePlant}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Desactivar Planta Logística"
        message={`¿Está seguro de que desea desactivar lógicamente la planta "${plantToDelete?.name}"? Ya no estará disponible para nuevas asignaciones.`}
        confirmText="Desactivar"
        isDanger
        isLoading={deleting}
      />

      {/* Details & Resource Management Modal */}
      <PlantDetailsModal
        isOpen={isDetailsOpen}
        plant={plantForDetails}
        allPlants={filteredPlants}
        onClose={() => setIsDetailsOpen(false)}
      />
    </div>
  );
};

export default PlantsManager;
