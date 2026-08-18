import React, { useState } from 'react';
import { useUsers } from '../../../hooks/useUsers';
import { userRoleVariant } from '../../../utils';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Table, THead, TBody, TR, TH, TD } from '../../../components/ui/Table';
import { Badge } from '../../../components/ui/Badge';
import { Alert } from '../../../components/ui/Alert';
import { LoadingBlock } from '../../../components/ui/Spinner';
import { Pagination } from '../../../components/ui/Pagination';
import { UserFormModal } from '../../../components/dashboard/UsersManager/UserFormModal';
import { Plus, ToggleLeft, ToggleRight, Edit2 } from 'lucide-react';
import type { User } from '../../../types';

export const UsersTab: React.FC = () => {
  const {
    users,
    loading,
    error,
    registerUser,
    updateUser,
    toggleActive,
  } = useUsers();

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalItems = users.length;
  const paginatedUsers = users.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Modal control
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const handleToggleActive = async (userId: string) => {
    try {
      await toggleActive(userId);
    } catch (err) {
      console.error(err);
      alert('Error al alternar el estado del usuario.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Administración de Usuarios</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Crea, edita y suspende cuentas de usuario del sistema.</p>
        </div>
        <Button variant="primary" onClick={() => setIsRegisterOpen(true)}>
          <Plus className="h-4 w-4" />
          Registrar Usuario
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <LoadingBlock />
      ) : (
        <Card>
          <Table>
            <THead>
              <TR>
                <TH>Usuario / Nombre</TH>
                <TH>Emp. ID / Sucursal</TH>
                <TH>Email / Teléfono</TH>
                <TH>Rol del Sistema</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {paginatedUsers.map((u) => (
                <TR key={u.id}>
                  <TD>
                    <div className="font-semibold text-[var(--text-primary)] text-sm">{u.username}</div>
                    <div className="text-xs text-[var(--text-muted)]">{u.fullName || 'Sin nombre'}</div>
                  </TD>
                  <TD>
                    <div className="text-sm font-mono text-[var(--text-secondary)]">{u.employeeId || 'S/N'}</div>
                    <div className="text-xs text-[var(--accent)] font-medium">{u.branch || 'Flota General'}</div>
                  </TD>
                  <TD>
                    <div className="text-sm text-[var(--text-secondary)]">{u.email}</div>
                    <div className="text-xs text-[var(--text-muted)] font-mono">{u.phone || 'S/T'}</div>
                  </TD>
                  <TD>
                    <Badge variant={userRoleVariant(u.role)}>
                      {u.role}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge variant={u.active ? 'success' : 'default'}>
                      {u.active ? 'ACTIVO' : 'SUSPENDIDO'}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setSelectedUser(u); setIsEditOpen(true); }} title="Editar usuario">
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant={u.active ? 'danger' : 'success'}
                        size="sm"
                        onClick={() => handleToggleActive(u.id)}
                        title={u.active ? 'Suspender usuario' : 'Reactivar usuario'}
                      >
                        {u.active ? (
                          <ToggleRight className="h-3.5 w-3.5 text-rose-200" />
                        ) : (
                          <ToggleLeft className="h-3.5 w-3.5 text-emerald-200" />
                        )}
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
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

      {/* Register Modal */}
      <UserFormModal
        isOpen={isRegisterOpen}
        isEdit={false}
        user={null}
        registerUser={registerUser}
        updateUser={updateUser}
        onClose={() => setIsRegisterOpen(false)}
      />

      {/* Edit Modal */}
      <UserFormModal
        isOpen={isEditOpen}
        isEdit
        user={selectedUser}
        registerUser={registerUser}
        updateUser={updateUser}
        onClose={() => setIsEditOpen(false)}
      />
    </div>
  );
};
export default UsersTab;