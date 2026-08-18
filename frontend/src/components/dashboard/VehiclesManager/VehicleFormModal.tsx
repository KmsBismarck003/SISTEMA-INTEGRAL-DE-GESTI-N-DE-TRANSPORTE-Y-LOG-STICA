import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import type { Vehicle, VehiclePayload } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { fetchPlants } from '../../../services/plants.service';
import type { Plant } from '../../../types';

interface VehicleFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  vehicle: Vehicle | null;
  createVehicle: (payload: VehiclePayload) => Promise<void>;
  updateVehicle: (id: string, payload: VehiclePayload) => Promise<void>;
  onClose: () => void;
}

const INITIAL_STATE = {
  plate: '',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  type: 'CAMIONETA',
  capacityKg: 2000,
  odometerKm: 0,
  fuelType: 'DIESEL',
  branch: '',
};

export const VehicleFormModal: React.FC<VehicleFormModalProps> = ({
  isOpen,
  isEdit,
  vehicle,
  createVehicle,
  updateVehicle,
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
    if (isEdit && vehicle) {
      setForm({
        plate: vehicle.plate,
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        type: vehicle.type,
        capacityKg: vehicle.capacityKg,
        odometerKm: vehicle.odometerKm,
        fuelType: vehicle.fuelType,
        branch: vehicle.branch || (isSupervisor && user?.branch ? user.branch : ''),
      });
    } else {
      setForm({
        ...INITIAL_STATE,
        branch: isSupervisor && user?.branch ? user.branch : '',
      });
    }
    setFormError(null);
  }, [isOpen, isEdit, vehicle, isSupervisor, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.plate.trim() || !form.brand.trim() || !form.model.trim() || form.year < 1980 || form.capacityKg <= 0 || form.odometerKm < 0 || !form.branch.trim()) {
      setFormError('Por favor complete todos los campos con valores válidos.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: VehiclePayload = {
      plate: form.plate.toUpperCase(),
      brand: form.brand,
      model: form.model,
      year: form.year,
      type: form.type,
      capacityKg: form.capacityKg,
      odometerKm: form.odometerKm,
      fuelType: form.fuelType,
      branch: form.branch,
      status: isEdit && vehicle ? vehicle.status : 'AVAILABLE',
      active: true,
    };

    try {
      if (isEdit && vehicle) {
        await updateVehicle(vehicle.id, payload);
      } else {
        await createVehicle(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar el vehículo en el servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Editar Vehículo: ${vehicle?.plate}` : 'Registrar Nuevo Vehículo'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Patente / Placa"
            value={form.plate}
            onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase() })}
            placeholder="Ej: AA-123-BB"
            required
            disabled={submitting}
          />

          <Input
            label="Marca"
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            placeholder="Ej: Mercedes-Benz"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Modelo"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            placeholder="Ej: Sprinter"
            required
            disabled={submitting}
          />

          <Input
            label="Año del Modelo"
            type="number"
            value={form.year || ''}
            onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Select label="Tipo de Vehículo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="CAMIONETA">Camioneta de Reparto</option>
            <option value="VAN">Van Urbana</option>
            <option value="TRACTOCAMION">Tractocamión Pesado</option>
          </Select>

          <Select label="Tipo Combustible" value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })}>
            <option value="DIESEL">Diésel (Pesado)</option>
            <option value="GASOLINA">Gasolina Regular</option>
            <option value="ELECTRICO">Motor Eléctrico</option>
          </Select>

          <Input
            label="Capacidad Carga (kg)"
            type="number"
            value={form.capacityKg || ''}
            onChange={(e) => setForm({ ...form, capacityKg: Number(e.target.value) })}
            required
            disabled={submitting}
          />
        </div>

        {!isEdit && (
          <Input
            label="Kilometraje Inicial (km)"
            type="number"
            value={form.odometerKm}
            onChange={(e) => setForm({ ...form, odometerKm: Number(e.target.value) })}
            required
            disabled={submitting}
          />
        )}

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

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Vehículo' : 'Registrar Vehículo'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};