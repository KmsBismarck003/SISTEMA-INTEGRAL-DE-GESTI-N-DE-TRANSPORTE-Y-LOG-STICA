import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';
import type { Route, RoutePayload } from '../../../types';
import { calculateRoute } from '../../../services/routes.service';
import { RouteMap } from './RouteMap';

interface RouteFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  route: Route | null;
  createRoute: (payload: RoutePayload) => Promise<void>;
  updateRoute: (id: string, payload: RoutePayload) => Promise<void>;
  onClose: () => void;
}

const INITIAL_STATE = {
  name: '',
  origin: '',
  destination: '',
  distanceKm: 0,
  estimatedDurationMin: 0,
  originLat: undefined as number | undefined,
  originLng: undefined as number | undefined,
  destinationLat: undefined as number | undefined,
  destinationLng: undefined as number | undefined,
  geometry: undefined as string | undefined,
  routingProvider: undefined as string | undefined,
};

export const RouteFormModal: React.FC<RouteFormModalProps> = ({
  isOpen,
  isEdit,
  route,
  createRoute,
  updateRoute,
  onClose,
}) => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (isEdit && route) {
      setForm({
        name: route.name,
        origin: route.origin,
        destination: route.destination,
        distanceKm: route.distanceKm,
        estimatedDurationMin: route.estimatedDurationMin,
        originLat: route.originLat,
        originLng: route.originLng,
        destinationLat: route.destinationLat,
        destinationLng: route.destinationLng,
        geometry: route.geometry,
        routingProvider: route.routingProvider,
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setFormError(null);
  }, [isOpen, isEdit, route]);

  const handleCalculate = async () => {
    if (!form.origin.trim() || !form.destination.trim()) {
      setFormError('Debe ingresar origen y destino para poder calcular la ruta.');
      return;
    }

    setCalculating(true);
    setFormError(null);

    try {
      const res = await calculateRoute({
        origin: form.origin,
        destination: form.destination,
      });

      setForm((prev) => ({
        ...prev,
        distanceKm: res.distanceKm,
        estimatedDurationMin: res.estimatedDurationMin,
        originLat: res.originLat,
        originLng: res.originLng,
        destinationLat: res.destinationLat,
        destinationLng: res.destinationLng,
        geometry: res.geometry,
        routingProvider: res.routingProvider,
      }));
    } catch (err: any) {
      console.error(err);
      setFormError(
        err.response?.data?.message ||
          'Error al calcular la ruta desde el motor OSRM. Verifique las direcciones o la disponibilidad del servicio.'
      );
    } finally {
      setCalculating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.origin.trim() ||
      !form.destination.trim() ||
      form.distanceKm <= 0 ||
      form.estimatedDurationMin <= 0
    ) {
      setFormError('Por favor complete todos los campos con valores válidos.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const payload: RoutePayload = {
      name: form.name,
      origin: form.origin,
      destination: form.destination,
      distanceKm: form.distanceKm,
      estimatedDurationMin: form.estimatedDurationMin,
      originLat: form.originLat,
      originLng: form.originLng,
      destinationLat: form.destinationLat,
      destinationLng: form.destinationLng,
      geometry: form.geometry,
      routingProvider: form.routingProvider,
      active: true,
    };

    try {
      if (isEdit && route) {
        await updateRoute(route.id, payload);
      } else {
        await createRoute(payload);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Error al guardar la ruta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Editar Ruta de Transporte' : 'Registrar Nueva Ruta'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input
          label="Nombre Identificador de Ruta"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Ej: CDMX - QRO Exprés"
          required
          disabled={submitting}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Punto de Origen"
            value={form.origin}
            onChange={(e) => setForm({ ...form, origin: e.target.value })}
            placeholder="Ej: CEDIS Norte CDMX"
            required
            disabled={submitting || calculating}
          />

          <Input
            label="Punto de Destino"
            value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            placeholder="Ej: Sucursal Querétaro"
            required
            disabled={submitting || calculating}
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCalculate}
            isLoading={calculating}
            disabled={submitting || !form.origin.trim() || !form.destination.trim()}
          >
            Calcular Ruta y Coordenadas
          </Button>
        </div>

        {form.originLat && form.destinationLat && (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Vista Previa del Mapa (Proveedor: {form.routingProvider || 'OSRM'})
            </span>
            <RouteMap
              originLat={form.originLat}
              originLng={form.originLng}
              destinationLat={form.destinationLat}
              destinationLng={form.destinationLng}
              geometry={form.geometry}
              height="220px"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Distancia Terrestre (km)"
            type="number"
            value={form.distanceKm || ''}
            onChange={(e) => setForm({ ...form, distanceKm: Number(e.target.value) })}
            placeholder="Ej: 220"
            required
            disabled={submitting}
            min={1}
          />

          <Input
            label="Tiempo Promedio Estimado (min)"
            type="number"
            value={form.estimatedDurationMin || ''}
            onChange={(e) => setForm({ ...form, estimatedDurationMin: Number(e.target.value) })}
            placeholder="Ej: 180"
            required
            disabled={submitting}
            min={1}
          />
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            {isEdit ? 'Actualizar Ruta' : 'Crear Ruta'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};