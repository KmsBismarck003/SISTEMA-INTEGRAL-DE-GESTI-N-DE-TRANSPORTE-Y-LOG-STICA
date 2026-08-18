import React, { useEffect, useState } from 'react';
import { Modal, Input, Select, Button, Alert } from '../../ui';
import { getDefaultFormSelections } from '../../../hooks/useDeliveries';
import type { Client, Operator, Route, Vehicle } from '../../../types';
import { RouteMap } from '../RoutesManager/RouteMap';

interface DeliveryFormModalProps {
  isOpen: boolean;
  clients: Client[];
  routes: Route[];
  vehicles: Vehicle[];
  operators: Operator[];
  createDelivery: (payload: {
    deliveryCode: string;
    clientId: string;
    routeId: string;
    vehicleId: string;
    operatorId: string;
    date: string;
    scheduledTime: string;
    estimatedDurationMin: number;
    delayMin: number;
    delayReason: string;
    cargoType?: string;
    cargoDescription?: string;
    cargoWeightKg?: number;
    cargoQuantity?: number;
    status: string;
    incidents: [];
    active: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export const DeliveryFormModal: React.FC<DeliveryFormModalProps> = ({
  isOpen,
  clients,
  routes,
  vehicles,
  operators,
  createDelivery,
  onClose,
}) => {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedOperatorId, setSelectedOperatorId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [estDuration, setEstDuration] = useState(120);
  const [cargoType, setCargoType] = useState('');
  const [cargoDescription, setCargoDescription] = useState('');
  const [cargoWeightKg, setCargoWeightKg] = useState('');
  const [cargoQuantity, setCargoQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setCargoType('');
    setCargoDescription('');
    setCargoWeightKg('');
    setCargoQuantity('');

    const defaults = getDefaultFormSelections(routes, vehicles, operators, clients);
    setSelectedClientId(defaults.selectedClientId);
    setSelectedRouteId(defaults.selectedRouteId);
    setSelectedVehicleId(defaults.selectedVehicleId);
    setSelectedOperatorId(defaults.selectedOperatorId);
    setEstDuration(defaults.estDuration);
    setDeliveryDate(new Date().toISOString().split('T')[0]);
    setScheduledTime('08:00');
  }, [isOpen, clients, routes, vehicles, operators]);

  const selectedRouteObj = routes.find((r) => r.id === selectedRouteId);

  const handleRouteChange = (routeId: string) => {
    setSelectedRouteId(routeId);
    const route = routes.find((r) => r.id === routeId);
    if (route) {
      setEstDuration(route.estimatedDurationMin);
    }
  };

  const handleCreateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId || !selectedRouteId || !selectedVehicleId || !selectedOperatorId) {
      setFormError('Por favor asigne un cliente, una ruta, un vehículo y un operador.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const code = `DLV-${Math.floor(100000 + Math.random() * 900000)}`;
      await createDelivery({
        deliveryCode: code,
        clientId: selectedClientId,
        routeId: selectedRouteId,
        vehicleId: selectedVehicleId,
        operatorId: selectedOperatorId,
        date: new Date(deliveryDate).toISOString(),
        scheduledTime,
        estimatedDurationMin: estDuration,
        delayMin: 0,
        delayReason: 'NINGUNA',
        cargoType,
        cargoDescription,
        cargoWeightKg: cargoWeightKg ? Number(cargoWeightKg) : undefined,
        cargoQuantity: cargoQuantity ? Number(cargoQuantity) : undefined,
        status: 'PENDING',
        incidents: [],
        active: true,
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al agendar el despacho.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Nuevo Despacho">
      <form onSubmit={handleCreateDelivery} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Cliente Destinatario"
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            disabled={submitting}
          >
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>

          <Select
            label="Ruta de Reparto"
            value={selectedRouteId}
            onChange={(e) => handleRouteChange(e.target.value)}
            disabled={submitting}
          >
            {routes.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.distanceKm} km)</option>)}
          </Select>
        </div>

        {selectedRouteObj?.originLat && selectedRouteObj?.destinationLat && (
          <div className="space-y-2">
            <span className="text-[10px] text-slate-500 uppercase font-mono block">Mapa de Ruta Asignada</span>
            <RouteMap
              originLat={selectedRouteObj.originLat}
              originLng={selectedRouteObj.originLng}
              destinationLat={selectedRouteObj.destinationLat}
              destinationLng={selectedRouteObj.destinationLng}
              geometry={selectedRouteObj.geometry}
              height="160px"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Vehículo Asignado"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            disabled={submitting}
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plate} - {v.brand} {v.model} ({v.status})
              </option>
            ))}
          </Select>

          <Select
            label="Conductor Asignado"
            value={selectedOperatorId}
            onChange={(e) => setSelectedOperatorId(e.target.value)}
            disabled={submitting}
          >
            {operators
              .filter((o) => o.status === 'AVAILABLE')
              .map((o) => {
                const expired = o.licenseExpiry && new Date(o.licenseExpiry) < new Date();
                return (
                  <option key={o.id} value={o.id}>
                    {o.name} {expired ? '(LICENCIA VENCIDA)' : ''}
                  </option>
                );
              })}
            {operators.filter((o) => o.status === 'AVAILABLE').length === 0 && (
              <option value="">No hay conductores disponibles</option>
            )}
          </Select>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Input
            label="Fecha Programada"
            type="date"
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            required
            disabled={submitting}
          />

          <Input
            label="Hora Salida"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            required
            disabled={submitting}
          />

          <Input
            label="Duración Estimada (min)"
            type="number"
            value={estDuration}
            onChange={(e) => setEstDuration(Number(e.target.value))}
            required
            disabled={submitting}
            min={1}
          />
        </div>

        <div className="border-t border-slate-800/40 pt-4">
          <span className="block text-[10px] text-slate-500 uppercase font-mono mb-2">Datos de Carga</span>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Tipo de Carga"
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value)}
              disabled={submitting}
            >
              <option value="">Sin especificar</option>
              <option value="Productos electrónicos">Productos electrónicos</option>
              <option value="Alimentos perecederos">Alimentos perecederos</option>
              <option value="Materiales de construcción">Materiales de construcción</option>
              <option value="Textiles y ropa">Textiles y ropa</option>
              <option value="Maquinaria y equipos">Maquinaria y equipos</option>
              <option value="Farmacéuticos">Farmacéuticos</option>
              <option value="Otro">Otro</option>
            </Select>

            <Input
              label="Descripción de la Carga"
              value={cargoDescription}
              onChange={(e) => setCargoDescription(e.target.value)}
              placeholder="Ej. 20 cajas de pantallas LED"
              disabled={submitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <Input
              label="Peso (kg)"
              type="number"
              value={cargoWeightKg}
              onChange={(e) => setCargoWeightKg(e.target.value)}
              placeholder="Ej. 850"
              min={0}
              disabled={submitting}
            />

            <Input
              label="Cantidad"
              type="number"
              value={cargoQuantity}
              onChange={(e) => setCargoQuantity(e.target.value)}
              placeholder="Ej. 20"
              min={0}
              disabled={submitting}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            Programar Despacho
          </Button>
        </div>
      </form>
    </Modal>
  );
};