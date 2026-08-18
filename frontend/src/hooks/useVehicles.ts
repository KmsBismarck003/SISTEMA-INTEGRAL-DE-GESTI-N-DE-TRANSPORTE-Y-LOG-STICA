import { useCallback, useEffect, useState } from 'react';
import {
  fetchVehicles,
  createVehicle as createVehicleService,
  updateVehicle as updateVehicleService,
  updateVehicleStatus as updateVehicleStatusService,
  updateVehicleOdometer as updateVehicleOdometerService,
  deleteVehicle as deleteVehicleService,
} from '../services/vehicles.service';
import { fetchMaintenanceRecords } from '../services/maintenance.service';
import type { Vehicle, VehiclePayload, MaintenanceRecord } from '../types';

export const useVehicles = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenances, setMaintenances] = useState<MaintenanceRecord[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehData, maintData] = await Promise.all([
        fetchVehicles(),
        fetchMaintenanceRecords(),
      ]);
      setVehicles(vehData);
      setFilteredVehicles(vehData);
      setMaintenances(maintData || []);
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar la flota de vehículos del backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    let filtered = vehicles;

    if (search.trim() !== '') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (v) =>
          v.plate.toLowerCase().includes(q) ||
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter((v) => v.status === statusFilter);
    }

    setFilteredVehicles(filtered);
  }, [search, statusFilter, vehicles]);

  const createVehicle = async (payload: VehiclePayload): Promise<void> => {
    await createVehicleService(payload);
    await loadVehicles();
  };

  const updateVehicle = async (id: string, payload: VehiclePayload): Promise<void> => {
    await updateVehicleService(id, payload);
    await loadVehicles();
  };

  const updateStatus = async (id: string, status: string): Promise<void> => {
    await updateVehicleStatusService(id, status);
    await loadVehicles();
  };

  const updateOdometer = async (id: string, odometerKm: number): Promise<void> => {
    await updateVehicleOdometerService(id, odometerKm);
    await loadVehicles();
  };

  const removeVehicle = async (id: string): Promise<void> => {
    await deleteVehicleService(id);
    await loadVehicles();
  };

  const getMaintenanceLocation = (vehicleId: string): string | null => {
    const activeMaint = maintenances.find(
      (m) => m.vehicleId === vehicleId && (m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS')
    );
    return activeMaint ? activeMaint.provider : null;
  };

  return {
    vehicles,
    maintenances,
    filteredVehicles,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createVehicle,
    updateVehicle,
    updateStatus,
    updateOdometer,
    removeVehicle,
    getMaintenanceLocation,
    reload: loadVehicles,
  };
};