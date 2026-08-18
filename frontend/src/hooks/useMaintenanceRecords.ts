import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchMaintenanceRecords,
  createMaintenanceRecord as createMaintenanceService,
  updateMaintenanceStatus as updateMaintenanceStatusService,
  deleteMaintenanceRecord as deleteMaintenanceService,
} from '../services/maintenance.service';
import { fetchVehicles } from '../services/vehicles.service';
import type { MaintenanceRecord, MaintenancePayload, Vehicle } from '../types';

export const useMaintenanceRecords = () => {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [maintData, vehiclesData] = await Promise.all([
        fetchMaintenanceRecords(),
        fetchVehicles(),
      ]);
      setRecords(maintData);
      setVehicles(vehiclesData);
    } catch (err) {
      console.error(err);
      setError('Error al obtener los registros de mantenimiento del backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (startDate && r.date.substring(0, 10) < startDate) return false;
      if (endDate && r.date.substring(0, 10) > endDate) return false;
      return true;
    });
  }, [records, startDate, endDate]);

  const overdueRecords = useMemo(() => {
    const now = new Date();
    return records.filter(
      (r) => r.status === 'SCHEDULED' && new Date(r.nextMaintenanceDate) < now
    );
  }, [records]);

  const getVehicleLabel = useCallback(
    (vehicleId: string): string => {
      const v = vehicles.find((veh) => veh.id === vehicleId);
      return v ? `${v.brand} ${v.model} (${v.plate})` : 'Vehículo Desconocido';
    },
    [vehicles]
  );

  const createRecord = async (payload: MaintenancePayload): Promise<void> => {
    await createMaintenanceService(payload);
    await loadData();
  };

  const completeRecord = async (id: string, notes?: string): Promise<void> => {
    await updateMaintenanceStatusService(id, 'COMPLETED', notes);
    await loadData();
  };

  const removeRecord = async (id: string): Promise<void> => {
    await deleteMaintenanceService(id);
    await loadData();
  };

  return {
    records,
    vehicles,
    loading,
    error,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    filteredRecords,
    overdueRecords,
    getVehicleLabel,
    createRecord,
    completeRecord,
    removeRecord,
    reload: loadData,
  };
};