import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useOperators } from '../../../hooks/useOperators';
import { PageHeader, Button, Input, Select, Card, Alert, ConfirmModal, LoadingBlock, Pagination } from '../../ui';
import { isPowerUserRole } from '../../../utils';
import { Users, Plus, Search } from 'lucide-react';
import { OperatorsTable } from './OperatorsTable';
import { OperatorFormModal } from './OperatorFormModal';
import type { Operator } from '../../../types';

export const OperatorsManager: React.FC = () => {
  const { user } = useAuth();
  const {
    filteredOperators,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createOperator,
    updateOperator,
    updateStatus,
    removeOperator,
  } = useOperators();

  const isPowerUser = isPowerUserRole(user?.role);

  // Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(null);

  // Deletion Modal
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [operatorToDelete, setOperatorToDelete] = useState<Operator | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const totalItems = filteredOperators.length;
  const paginatedOperators = filteredOperators.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenCreate = () => {
    setIsEdit(false);
    setSelectedOperator(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (o: Operator) => {
    setIsEdit(true);
    setSelectedOperator(o);
    setIsModalOpen(true);
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateStatus(id, status);
    } catch (err) {
      console.error(err);
      alert('Error al actualizar el estado del operador');
    }
  };

  const handleOpenDelete = (o: Operator) => {
    setOperatorToDelete(o);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!operatorToDelete) return;
    setDeleting(true);
    try {
      await removeOperator(operatorToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al dar de baja el operador.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Nómina de Operadores"
        description="Supervise disponibilidad, licencias de conducir y estatus de asignación."
        icon={<Users className="h-5 w-5 text-indigo-400" />}
        action={
          isPowerUser && (
            <Button variant="primary" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 mr-1.5" />
              Registrar Operador
            </Button>
          )
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Filters */}
      <Card className="py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            placeholder="Buscar por nombre, documento o licencia..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="h-4 w-4" />}
          />

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Estado del Operador"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="AVAILABLE">Disponible</option>
            <option value="ACTIVE">En Reparto (Activo)</option>
            <option value="SUSPENDED">Suspendido</option>
          </Select>
        </div>
      </Card>

      {/* List */}
      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <OperatorsTable
            operators={paginatedOperators}
            isPowerUser={isPowerUser}
            onUpdateStatus={handleUpdateStatus}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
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
      <OperatorFormModal
        isOpen={isModalOpen}
        isEdit={isEdit}
        operator={selectedOperator}
        createOperator={createOperator}
        updateOperator={updateOperator}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Dar de Baja Operador"
        message={`¿Está seguro de que desea suspender de forma lógica al chofer "${operatorToDelete?.name}"? Se conservará su historial pero no podrá ser asignado a nuevos repartos.`}
        confirmText="Dar de Baja"
        isDanger
        isLoading={deleting}
      />
    </div>
  );
};
export default OperatorsManager;