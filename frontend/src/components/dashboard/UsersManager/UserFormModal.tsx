import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import type { RegisterUserPayload, UpdateUserPayload, User } from '../../../types';

interface UserFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  user: User | null;
  registerUser: (payload: RegisterUserPayload) => Promise<void>;
  updateUser: (id: string, payload: UpdateUserPayload) => Promise<void>;
  onClose: () => void;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  isEdit,
  user,
  registerUser,
  updateUser,
  onClose,
}) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('OPERATOR');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');
  const [employeeId, setEmployeeId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setPassword('');
    if (isEdit && user) {
      setUsername(user.username);
      setEmail(user.email);
      setRole(user.role);
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setBranch(user.branch || '');
      setEmployeeId(user.employeeId || '');
    } else {
      setUsername('');
      setEmail('');
      setRole('OPERATOR');
      setFullName('');
      setPhone('');
      setBranch('');
      setEmployeeId('');
    }
  }, [isOpen, isEdit, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEdit) {
      if (!user) return;
      setSubmitting(true);
      setFormError(null);
      try {
        await updateUser(user.id, {
          email,
          role,
          fullName,
          phone,
          branch,
          employeeId,
          password: password.trim() ? password : undefined,
        });
        onClose();
      } catch (err: any) {
        console.error(err);
        setFormError(err.response?.data?.message || 'Error al actualizar el usuario.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!username.trim() || !email.trim() || !password.trim()) {
      setFormError('Por favor complete todos los campos obligatorios.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await registerUser({
        username,
        email,
        password,
        role,
        fullName,
        phone,
        branch,
        employeeId,
        active: true,
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al registrar al usuario.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Editar Usuario: ${user?.username}` : 'Registrar Nuevo Usuario'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        {!isEdit && (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre de Usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: admin_central"
              required
              disabled={submitting}
            />

            <Input
              label="Nombre Completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej: Juan Pérez López"
              required
              disabled={submitting}
            />
          </div>
        )}

        {isEdit && (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre Completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={submitting}
            />

            <Input
              label="Teléfono Móvil"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              disabled={submitting}
            />
          </div>
        )}

        {!isEdit && (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Correo Electrónico"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@siglog.com"
              required
              disabled={submitting}
            />

            <Input
              label="Teléfono Móvil"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ej: 5599887766"
              required
              disabled={submitting}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="ID de Empleado"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="Ej: EMP-0092"
            required
            disabled={submitting}
          />

          <Input
            label="Sucursal / Centro de Control"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Ej: Hub Central Guadalajara"
            required
            disabled={submitting}
          />
        </div>

        {isEdit && (
          <Input
            label="Correo Electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={submitting}
          />
        )}

        {isEdit ? (
          <Input
            label="Cambiar Contraseña (Dejar vacío para conservar actual)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nueva contraseña temporal"
            disabled={submitting}
          />
        ) : (
          <Input
            label="Contraseña Temporal"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            required
            disabled={submitting}
          />
        )}

        <Select
          label="Rol de Acceso"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          disabled={submitting}
        >
          <option value="OPERATOR">OPERATOR (Operador de campo / Chofer)</option>
          <option value="SUPERVISOR">SUPERVISOR (Control de despacho / Flota)</option>
          <option value="ANALYST">ANALYST (Gestión estratégica / ML)</option>
          <option value="ADMIN">ADMIN (Acceso Total y Seguridad)</option>
        </Select>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Usuario' : 'Guardar Usuario'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};