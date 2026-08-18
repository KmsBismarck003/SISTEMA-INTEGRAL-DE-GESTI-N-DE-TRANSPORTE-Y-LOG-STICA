import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';
import type { Plant, PlantPayload } from '../../../types';

interface PlantFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  plant: Plant | null;
  createPlant: (payload: PlantPayload) => Promise<void>;
  updatePlant: (id: string, payload: PlantPayload) => Promise<void>;
  onClose: () => void;
}

const INITIAL_STATE = {
  name: '',
  code: '',
  city: '',
  state: '',
  address: '',
};

export const PlantFormModal: React.FC<PlantFormModalProps> = ({
  isOpen,
  isEdit,
  plant,
  createPlant,
  updatePlant,
  onClose,
}) => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (isEdit && plant) {
      setForm({
        name: plant.name || '',
        code: plant.code || '',
        city: plant.city || '',
        state: plant.state || '',
        address: plant.address || '',
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setFormError(null);
  }, [isOpen, isEdit, plant]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim() || !form.city.trim() || !form.state.trim() || !form.address.trim()) {
      setFormError('Por favor complete todos los campos obligatorios.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: PlantPayload = {
      name: form.name,
      code: form.code.toUpperCase(),
      city: form.city,
      state: form.state,
      address: form.address,
      active: true,
    };

    try {
      if (isEdit && plant) {
        await updatePlant(plant.id, payload);
      } else {
        await createPlant(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar la planta logástica.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Editar Datos de la Planta' : 'Registrar Nueva Planta Logística'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nombre de la Planta"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ej: Planta Toluca"
            required
            disabled={submitting}
          />

          <Input
            label="Código Identificador"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="Ej: PLT-TOL"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Ciudad"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            placeholder="Ej: Toluca"
            required
            disabled={submitting}
          />

          <Input
            label="Estado / Región"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            placeholder="Ej: Estado de México"
            required
            disabled={submitting}
          />
        </div>

        <Input
          label="Dirección Completa"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          placeholder="Ej: Calle 5 de Mayo #100, Zona Industrial"
          required
          disabled={submitting}
        />

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Planta' : 'Guardar Planta'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
