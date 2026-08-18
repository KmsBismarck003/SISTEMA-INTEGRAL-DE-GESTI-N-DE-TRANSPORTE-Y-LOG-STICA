import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import type { Operator, OperatorPayload } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { fetchPlants } from '../../../services/plants.service';
import type { Plant } from '../../../types';

interface OperatorFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  operator: Operator | null;
  createOperator: (payload: OperatorPayload) => Promise<void>;
  updateOperator: (id: string, payload: OperatorPayload) => Promise<void>;
  onClose: () => void;
}

const INITIAL_STATE = {
  name: '',
  documentId: '',
  licenseNumber: '',
  licenseType: '',
  licenseIssue: '',
  licenseExpiry: '',
  phone: '',
  email: '',
  branch: '',
};

export const OperatorFormModal: React.FC<OperatorFormModalProps> = ({
  isOpen,
  isEdit,
  operator,
  createOperator,
  updateOperator,
  onClose,
}) => {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';

  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [plants, setPlants] = useState<Plant[]>([]);

  useEffect(() => {
    if (isOpen && !isSupervisor) {
      fetchPlants().then(setPlants).catch(console.error);
    }
  }, [isOpen, isSupervisor]);

  useEffect(() => {
    if (!isOpen) return;
    if (isEdit && operator) {
      const formattedExpiry = operator.licenseExpiry ? operator.licenseExpiry.substring(0, 10) : '';
      const formattedIssue = operator.licenseIssue ? operator.licenseIssue.substring(0, 10) : '';
      setForm({
        name: operator.name,
        documentId: operator.documentId,
        licenseNumber: operator.licenseNumber,
        licenseType: operator.licenseType || '',
        licenseIssue: formattedIssue,
        licenseExpiry: formattedExpiry,
        phone: operator.phone,
        email: operator.email,
        branch: operator.branch || (isSupervisor && user?.branch ? user.branch : ''),
      });
    } else {
      setForm({
        ...INITIAL_STATE,
        branch: isSupervisor && user?.branch ? user.branch : '',
      });
    }
    setFormError(null);
  }, [isOpen, isEdit, operator, isSupervisor, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.documentId.trim() || !form.licenseNumber.trim() || !form.licenseType.trim() || !form.licenseIssue || !form.licenseExpiry || !form.email.trim() || !form.branch.trim()) {
      setFormError('Por favor complete todos los campos obligatorios.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: OperatorPayload = {
      name: form.name,
      documentId: form.documentId,
      licenseNumber: form.licenseNumber,
      licenseType: form.licenseType,
      licenseIssue: new Date(form.licenseIssue).toISOString(),
      licenseExpiry: new Date(form.licenseExpiry).toISOString(),
      phone: form.phone,
      email: form.email,
      branch: form.branch,
      status: isEdit && operator ? operator.status : 'AVAILABLE',
      active: true,
    };

    try {
      if (isEdit && operator) {
        await updateOperator(operator.id, payload);
      } else {
        await createOperator(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar el operador.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Editar Operador: ${operator?.name}` : 'Registrar Nuevo Operador'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input
          label="Nombre Completo"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Ej: Juan Carlos Pérez"
          required
          disabled={submitting}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Documento Identidad (ID)"
            value={form.documentId}
            onChange={(e) => setForm({ ...form, documentId: e.target.value })}
            placeholder="Ej: ID-9988-A"
            required
            disabled={submitting}
          />

          <Input
            label="Correo Electrónico"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="correo@siglog.com"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Número Licencia de Conducir"
            value={form.licenseNumber}
            onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
            placeholder="Ej: LIC-7722-MX"
            required
            disabled={submitting}
          />

          <Input
            label="Tipo de Licencia"
            value={form.licenseType}
            onChange={(e) => setForm({ ...form, licenseType: e.target.value })}
            placeholder="Ej: Federal A"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Fecha de Expedición"
            type="date"
            value={form.licenseIssue}
            onChange={(e) => setForm({ ...form, licenseIssue: e.target.value })}
            required
            disabled={submitting}
          />

          <Input
            label="Vencimiento de Licencia"
            type="date"
            value={form.licenseExpiry}
            onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })}
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Teléfono de Contacto"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Ej: +52 55 9988 7766"
            required
            disabled={submitting}
          />

          {isSupervisor ? (
            <Input
              label="Sucursal / Planta Asignada"
              value={form.branch}
              required
              disabled
            />
          ) : (
            <Select
              label="Sucursal / Planta Asignada"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              required
              disabled={submitting}
            >
              <option value="">Seleccione una planta...</option>
              {plants.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.code})
                </option>
              ))}
            </Select>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Datos' : 'Registrar Operador'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};