import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';
import type { Address, Client, ClientPayload } from '../../../types';

interface ClientFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  client: Client | null;
  createClient: (payload: ClientPayload) => Promise<void>;
  updateClient: (id: string, payload: ClientPayload) => Promise<void>;
  onClose: () => void;
}

const INITIAL_STATE = {
  name: '',
  documentId: '',
  contactName: '',
  email: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  zipCode: '',
};

export const ClientFormModal: React.FC<ClientFormModalProps> = ({
  isOpen,
  isEdit,
  client,
  createClient,
  updateClient,
  onClose,
}) => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (isEdit && client) {
      setForm({
        name: client.name || '',
        documentId: client.documentId || '',
        contactName: client.contactName || '',
        email: client.email || '',
        phone: client.phone || '',
        street: client.address?.street || '',
        city: client.address?.city || '',
        state: client.address?.state || '',
        zipCode: client.address?.zipCode || '',
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setFormError(null);
  }, [isOpen, isEdit, client]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.documentId.trim() || !form.contactName.trim() || !form.email.trim() || !form.phone.trim() || !form.street.trim() || !form.city.trim() || !form.state.trim() || !form.zipCode.trim()) {
      setFormError('Por favor complete todos los campos obligatorios.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: ClientPayload = {
      name: form.name,
      documentId: form.documentId.toUpperCase(),
      contactName: form.contactName,
      email: form.email,
      phone: form.phone,
      address: {
        street: form.street,
        city: form.city,
        state: form.state,
        zipCode: form.zipCode,
      } as Address,
      active: true,
    };

    try {
      if (isEdit && client) {
        await updateClient(client.id, payload);
      } else {
        await createClient(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar el cliente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Editar Datos del Cliente' : 'Registrar Nuevo Cliente'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nombre / Razón Social"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ej: Distribuidora del Sur S.A."
            required
            disabled={submitting}
          />

          <Input
            label="Identificación Fiscal (RFC/NIT)"
            value={form.documentId}
            onChange={(e) => setForm({ ...form, documentId: e.target.value })}
            placeholder="Ej: DIS840915XX9"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Input
            label="Nombre de Contacto"
            value={form.contactName}
            onChange={(e) => setForm({ ...form, contactName: e.target.value })}
            placeholder="Ej: Ing. Carlos Pérez"
            required
            disabled={submitting}
          />

          <Input
            label="Correo Electrónico"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="contacto@cliente.com"
            required
            disabled={submitting}
          />

          <Input
            label="Teléfono de Contacto"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Ej: 5512345678"
            required
            disabled={submitting}
          />
        </div>

        <div className="border-t border-slate-800/80 my-2 pt-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide mb-3">Dirección del Cliente</h4>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Calle y Número"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              placeholder="Av. Juárez #450 int 4"
              required
              disabled={submitting}
            />

            <Input
              label="Ciudad"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Guadalajara"
              required
              disabled={submitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mt-3">
            <Input
              label="Estado / Provincia"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="Jalisco"
              required
              disabled={submitting}
            />

            <Input
              label="Código Postal"
              value={form.zipCode}
              onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
              placeholder="44100"
              required
              disabled={submitting}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Cliente' : 'Guardar Cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};