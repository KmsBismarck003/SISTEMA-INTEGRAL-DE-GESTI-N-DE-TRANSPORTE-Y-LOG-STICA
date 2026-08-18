import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import type { MaintenancePayload, Vehicle } from '../../../types';

interface MaintenanceFormModalProps {
  isOpen: boolean;
  vehicles: Vehicle[];
  createRecord: (payload: MaintenancePayload) => Promise<void>;
  onClose: () => void;
}

export const MaintenanceFormModal: React.FC<MaintenanceFormModalProps> = ({
  isOpen,
  vehicles,
  createRecord,
  onClose,
}) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [type, setType] = useState('PREVENTIVE');
  const [odometerKm, setOdometerKm] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState<number>(0);
  const [provider, setProvider] = useState('');
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState('');
  const [maintStatus, setMaintStatus] = useState('SCHEDULED');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setType('PREVENTIVE');
    setDescription('');
    setCost(0);
    setProvider('');
    setNextMaintenanceDate('');
    setMaintStatus('SCHEDULED');
    setFormError(null);
    if (vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
      setOdometerKm(vehicles[0].odometerKm);
    }
  }, [isOpen, vehicles]);

  const handleVehicleChange = (vId: string) => {
    setSelectedVehicleId(vId);
    const vehicle = vehicles.find((v) => v.id === vId);
    if (vehicle) {
      setOdometerKm(vehicle.odometerKm);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId || odometerKm <= 0 || !description.trim() || cost <= 0 || !provider.trim() || !nextMaintenanceDate) {
      setFormError('Por favor complete todos los campos con valores válidos.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: MaintenancePayload = {
      vehicleId: selectedVehicleId,
      type,
      odometerKm,
      description,
      cost,
      provider,
      nextMaintenanceDate: new Date(nextMaintenanceDate).toISOString(),
      status: maintStatus,
      date: new Date().toISOString(),
    };

    try {
      await createRecord(payload);
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al agendar el mantenimiento.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Agendar Mantenimiento">
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <Select
          label="Seleccionar Vehículo de la Flota"
          value={selectedVehicleId}
          onChange={(e) => handleVehicleChange(e.target.value)}
          disabled={submitting}
        >
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand} {v.model} ({v.plate}) - {v.odometerKm} km actuales
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Tipo de Mantenimiento"
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={submitting}
          >
            <option value="PREVENTIVE">Mantenimiento Preventivo (Afinación, Cambio de Aceite)</option>
            <option value="CORRECTIVE">Mantenimiento Correctivo (Reparación de Falla)</option>
          </Select>

          <Input
            label="Odómetro Actual al Ingreso (km)"
            type="number"
            value={odometerKm || ''}
            onChange={(e) => setOdometerKm(Number(e.target.value))}
            placeholder="Lectura actual"
            required
            disabled={submitting}
          />
        </div>

        <Input
          label="Descripción del Trabajo / Diagnóstico"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ej: Cambio de balatas delanteras y rectificación de discos"
          required
          disabled={submitting}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Costo Estimado / Presupuesto (MXN)"
            type="number"
            value={cost || ''}
            onChange={(e) => setCost(Number(e.target.value))}
            placeholder="Costo total estimado"
            required
            disabled={submitting}
            min={1}
          />

          <Input
            label="Taller / Proveedor del Servicio"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder="Ej: Taller Mecánico San José"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Próxima Fecha Programada"
            type="date"
            value={nextMaintenanceDate}
            onChange={(e) => setNextMaintenanceDate(e.target.value)}
            required
            disabled={submitting}
          />

          <Select
            label="Estado de Agenda"
            value={maintStatus}
            onChange={(e) => setMaintStatus(e.target.value)}
            disabled={submitting}
          >
            <option value="SCHEDULED">SCHEDULED (Agendado y retenido)</option>
            <option value="IN_PROGRESS">IN PROGRESS (Vehículo ingresado al taller)</option>
          </Select>
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            Agendar Servicio
          </Button>
        </div>
      </form>
    </Modal>
  );
};