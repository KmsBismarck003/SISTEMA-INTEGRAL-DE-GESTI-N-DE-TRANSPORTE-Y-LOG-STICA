import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import { CheckCircle } from 'lucide-react';
import type { FuelRecordPayload, Vehicle } from '../../../types';

interface FuelFormModalProps {
  isOpen: boolean;
  vehicles: Vehicle[];
  createRecord: (payload: FuelRecordPayload) => Promise<void>;
  onClose: () => void;
}

export const FuelFormModal: React.FC<FuelFormModalProps> = ({
  isOpen,
  vehicles,
  createRecord,
  onClose,
}) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [liters, setLiters] = useState<number>(0);
  const [cost, setCost] = useState<number>(0);
  const [odometerKm, setOdometerKm] = useState<number>(0);
  const [fuelType, setFuelType] = useState('Magna');
  const [gasStation, setGasStation] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [ticketPhoto, setTicketPhoto] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLiters(0);
    setCost(0);
    setFuelType('Magna');
    setGasStation('');
    setTicketNumber('');
    setTicketPhoto('');
    setFormError(null);
    if (vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
      setOdometerKm(vehicles[0].odometerKm);
    }
  }, [isOpen, vehicles]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setTicketPhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleVehicleChange = (vId: string) => {
    setSelectedVehicleId(vId);
    const vehicle = vehicles.find((v) => v.id === vId);
    if (vehicle) {
      setOdometerKm(vehicle.odometerKm);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId || liters <= 0 || cost <= 0 || odometerKm <= 0 || !gasStation.trim()) {
      setFormError('Por favor ingrese valores numéricos positivos y complete los datos obligatorios.');
      return;
    }

    const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
    if (selectedVehicle && odometerKm < selectedVehicle.odometerKm) {
      setFormError(`El kilometraje ingresado no puede ser menor al kilometraje actual del vehículo (${selectedVehicle.odometerKm} km).`);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: FuelRecordPayload = {
      vehicleId: selectedVehicleId,
      liters,
      cost,
      odometerKm,
      fuelType,
      gasStation,
      ticketNumber,
      ticketPhoto,
      date: new Date().toISOString(),
    };

    try {
      await createRecord(payload);
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar la recarga de combustible.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Recarga de Combustible">
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <Select
          label="Vehículo Relacionado"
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
          <Input
            label="Volumen Cargado (Litros)"
            type="number"
            step="0.01"
            value={liters || ''}
            onChange={(e) => setLiters(Number(e.target.value))}
            placeholder="Ej: 45.5"
            required
            disabled={submitting}
            min={1}
          />

          <Input
            label="Costo de la Recarga (MXN)"
            type="number"
            step="0.01"
            value={cost || ''}
            onChange={(e) => setCost(Number(e.target.value))}
            placeholder="Ej: 1050.00"
            required
            disabled={submitting}
            min={1}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Lectura del Odómetro (km)"
            type="number"
            step="0.1"
            value={odometerKm || ''}
            onChange={(e) => setOdometerKm(Number(e.target.value))}
            placeholder="Odómetro actual"
            required
            disabled={submitting}
          />

          <Select
            label="Tipo de Gasolina"
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value)}
            disabled={submitting}
          >
            <option value="Magna">Gasolina Regular (Magna / Verde)</option>
            <option value="Premium">Gasolina Premium (Roja)</option>
            <option value="Diesel">Diésel (Pesado)</option>
          </Select>
        </div>

        <Input
          label="Establecimiento / Gasolinera"
          value={gasStation}
          onChange={(e) => setGasStation(e.target.value)}
          placeholder="Ej: Gasolinera Pemex Suc. 4322"
          required
          disabled={submitting}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Número de Ticket o Factura"
            value={ticketNumber}
            onChange={(e) => setTicketNumber(e.target.value)}
            placeholder="Ej: TKT-9874"
            required
            disabled={submitting}
          />

          <div>
            <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Foto del Ticket / Evidencia (Requerido)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              required
              disabled={submitting}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            />
            {ticketPhoto && (
              <div className="mt-2 text-xxs text-emerald-400 flex items-center gap-1">
                <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Archivo cargado con éxito</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            Guardar Registro
          </Button>
        </div>
      </form>
    </Modal>
  );
};