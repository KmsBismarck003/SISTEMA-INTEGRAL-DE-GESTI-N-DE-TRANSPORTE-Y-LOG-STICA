import { useCallback, useEffect, useState } from 'react';
import { fetchDeliveries, confirmDelivery, reportDeliveryIncident, updateDeliveryStatus } from '../services/deliveries.service';
import { fetchOperators } from '../services/operators.service';
import { fetchClients } from '../services/clients.service';
import { fetchRoutes } from '../services/routes.service';
import { fetchVehicles } from '../services/vehicles.service';
import type { Client, Delivery, DeliveryConfirmationPayload, IncidentPayload, Operator, Route, Vehicle } from '../types';
import type { AuthUser } from '../types/auth';

export const useMyDeliveries = (user: AuthUser | null) => {
  const [operatorProfile, setOperatorProfile] = useState<Operator | null>(null);
  const [myDeliveries, setMyDeliveries] = useState<Delivery[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [opsData, delData, cliData, routeData, vehData] = await Promise.all([
        fetchOperators(),
        fetchDeliveries(),
        fetchClients(),
        fetchRoutes(),
        fetchVehicles(),
      ]);

      setClients(cliData);
      setRoutes(routeData);
      setVehicles(vehData);

      const matched = opsData.find(
        (o) => o.userId === user?.id || o.email?.toLowerCase() === user?.email?.toLowerCase()
      );

      if (matched) {
        setOperatorProfile(matched);
        setMyDeliveries(delData.filter((d) => d.operatorId === matched.id));
      } else {
        setOperatorProfile(null);
        setError('Tu usuario no está vinculado a ningún operador. Contacta a un administrador para vincularlo.');
        setMyDeliveries([]);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || 'Error al obtener la información de entregas asignadas.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (id: string, status: string): Promise<void> => {
    await updateDeliveryStatus(id, status);
    await loadData();
  };

  const confirmDeliveryStatus = async (id: string, payload: DeliveryConfirmationPayload): Promise<void> => {
    await confirmDelivery(id, payload);
    await loadData();
  };

  const submitIncident = async (id: string, payload: IncidentPayload, targetStatus: string): Promise<void> => {
    await reportDeliveryIncident(id, payload);
    await updateDeliveryStatus(id, targetStatus);
    await loadData();
  };

  return {
    operatorProfile,
    myDeliveries,
    clients,
    routes,
    vehicles,
    loading,
    error,
    updateStatus,
    confirmDelivery: confirmDeliveryStatus,
    submitIncident,
    reload: loadData,
  };
};