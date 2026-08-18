import React, { useState, useEffect } from 'react';
import { useClients } from '../../../hooks/useClients';
import { PageHeader, Button, Input, Card, Alert, ConfirmModal, LoadingBlock, Pagination } from '../../ui';
import { Search, Plus, Users } from 'lucide-react';
import { ClientsTable } from './ClientsTable';
import { ClientFormModal } from './ClientFormModal';
import { ClientHistoryModal } from './ClientHistoryModal';
import type { Client } from '../../../types';

export const ClientsManager: React.FC = () => {
  const {
    filteredClients,
    loading,
    error,
    search,
    setSearch,
    createClient,
    updateClient,
    removeClient,
  } = useClients();

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Deletion state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  // History state
  const [historyClient, setHistoryClient] = useState<Client | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalItems = filteredClients.length;
  const paginatedClients = filteredClients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleOpenCreate = () => {
    setIsEdit(false);
    setSelectedClient(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (client: Client) => {
    setIsEdit(true);
    setSelectedClient(client);
    setIsModalOpen(true);
  };

  const handleOpenDelete = (client: Client) => {
    setClientToDelete(client);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!clientToDelete) return;
    setDeleting(true);
    try {
      await removeClient(clientToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al eliminar el cliente.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Administración de Clientes"
        description="Crea y administra la base de datos de tus destinatarios para los despachos logísticos."
        icon={<Users className="h-5 w-5 text-indigo-400" />}
        action={
          <Button variant="primary" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-1.5" />
            Registrar Cliente
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Filters */}
      <Card className="py-4">
        <Input
          placeholder="Buscar clientes por nombre, correo o dirección..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="h-4 w-4" />}
        />
      </Card>

      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <ClientsTable
            clients={paginatedClients}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            onHistory={setHistoryClient}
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
      <ClientFormModal
        isOpen={isModalOpen}
        isEdit={isEdit}
        client={selectedClient}
        createClient={createClient}
        updateClient={updateClient}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Client History Modal */}
      <ClientHistoryModal
        client={historyClient}
        onClose={() => setHistoryClient(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Suspender Cliente"
        message={`¿Está seguro de que desea eliminar lógicamente al cliente "${clientToDelete?.name}"? Se mantendrá en el historial pero ya no se le podrán asignar nuevos despachos.`}
        confirmText="Desactivar"
        isDanger
        isLoading={deleting}
      />
    </div>
  );
};
export default ClientsManager;