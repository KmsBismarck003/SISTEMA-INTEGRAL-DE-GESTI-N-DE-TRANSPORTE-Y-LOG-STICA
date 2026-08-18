import { useCallback, useEffect, useState } from 'react';
import {
  fetchDeliveries,
  createDelivery as createDeliveryService,
  updateDeliveryStatus as updateDeliveryStatusService,
  fetchDeliveryTimeline,
} from '../services/deliveries.service';
import { fetchClients } from '../services/clients.service';
import { fetchRoutes } from '../services/routes.service';
import { fetchVehicles } from '../services/vehicles.service';
import { fetchOperators } from '../services/operators.service';
import type { Client, Delivery, Operator, Route, TimelineEvent, Vehicle } from '../types';

export const useDeliveries = () => {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [filteredDeliveries, setFilteredDeliveries] = useState<Delivery[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [delData, cliData, routeData, vehData, opData] = await Promise.all([
        fetchDeliveries(),
        fetchClients(),
        fetchRoutes(),
        fetchVehicles(),
        fetchOperators(),
      ]);

      setDeliveries(delData);
      setFilteredDeliveries(delData);
      setClients(cliData);
      setRoutes(routeData);
      setVehicles(vehData);
      setOperators(opData);
    } catch (err) {
      console.error(err);
      setError('Error al conectar con los servicios de despachos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const getClientName = useCallback(
    (id: string): string => {
      const cli = clients.find((c) => c.id === id);
      return cli ? cli.name : `Cliente (${id.substring(0, 5)}...)`;
    },
    [clients]
  );

  const getRouteName = useCallback(
    (id: string): string => {
      const rt = routes.find((r) => r.id === id);
      return rt ? rt.name : `Ruta (${id.substring(0, 5)}...)`;
    },
    [routes]
  );

  const getVehiclePlate = useCallback(
    (id: string): string => {
      const v = vehicles.find((x) => x.id === id);
      return v ? `${v.plate} (${v.brand})` : 'Vehículo no asignado';
    },
    [vehicles]
  );

  const getOperatorName = useCallback(
    (id: string): string => {
      const o = operators.find((x) => x.id === id);
      return o ? o.name : 'Chofer no asignado';
    },
    [operators]
  );

  useEffect(() => {
    let filtered = deliveries;

    if (search.trim() !== '') {
      const q = search.toLowerCase();
      filtered = filtered.filter((d) => {
        const clientName = getClientName(d.clientId).toLowerCase();
        return d.deliveryCode.toLowerCase().includes(q) || clientName.includes(q);
      });
    }

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter((d) => d.status === statusFilter);
    }

    if (startDate) {
      filtered = filtered.filter((d) => {
        const dDate = d.date ? d.date.substring(0, 10) : '';
        return dDate >= startDate;
      });
    }

    if (endDate) {
      filtered = filtered.filter((d) => {
        const dDate = d.date ? d.date.substring(0, 10) : '';
        return dDate <= endDate;
      });
    }

    setFilteredDeliveries(filtered);
  }, [search, statusFilter, startDate, endDate, deliveries, getClientName]);

  const createDelivery = useCallback(
    async (payload: {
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
    }): Promise<void> => {
      await createDeliveryService(payload);
      await loadAllData();
    },
    [loadAllData]
  );

  const updateStatus = useCallback(
    async (id: string, status: string): Promise<void> => {
      await updateDeliveryStatusService(id, status);
      await loadAllData();
    },
    [loadAllData]
  );

  const updateStatusWithIncident = useCallback(
    async (id: string, status: string, incidentText: string): Promise<void> => {
      await updateDeliveryStatusService(id, status, incidentText);
      await loadAllData();
    },
    [loadAllData]
  );

  const fetchTimeline = useCallback(async (deliveryId: string): Promise<TimelineEvent[]> => {
    return fetchDeliveryTimeline(deliveryId);
  }, []);

  return {
    deliveries,
    filteredDeliveries,
    clients,
    routes,
    vehicles,
    operators,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    getClientName,
    getRouteName,
    getVehiclePlate,
    getOperatorName,
    createDelivery,
    updateStatus,
    updateStatusWithIncident,
    fetchTimeline,
    reload: loadAllData,
  };
};

export const getDefaultFormSelections = (routes: Route[], vehicles: Vehicle[], operators: Operator[], clients: Client[]) => {
  const selectedClientId = clients.length > 0 ? clients[0].id : '';
  const selectedRouteId = routes.length > 0 ? routes[0].id : '';
  const estDuration = routes.length > 0 ? routes[0].estimatedDurationMin : 120;

  const availableVeh = vehicles.filter((v) => v.status === 'AVAILABLE');
  const selectedVehicleId = availableVeh.length > 0 ? availableVeh[0].id : vehicles.length > 0 ? vehicles[0].id : '';

  const isLicenseExpired = (expiryStr: string) => {
    if (!expiryStr) return true;
    return new Date(expiryStr) < new Date();
  };

  const availableOp = operators.filter((o) => o.status === 'AVAILABLE' && !isLicenseExpired(o.licenseExpiry));
  const selectedOperatorId = availableOp.length > 0 ? availableOp[0].id : '';

  return { selectedClientId, selectedRouteId, selectedVehicleId, selectedOperatorId, estDuration };
};