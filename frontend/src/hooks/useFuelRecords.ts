import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchFuelRecords,
  createFuelRecord as createFuelService,
  updateFuelStatus as updateFuelStatusService,
  deleteFuelRecord as deleteFuelService,
} from '../services/fuel.service';
import { fetchVehicles } from '../services/vehicles.service';
import type { FuelRecord, FuelRecordPayload, Vehicle } from '../types';

export const useFuelRecords = () => {
  const [records, setRecords] = useState<FuelRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recordsData, vehiclesData] = await Promise.all([
        fetchFuelRecords(),
        fetchVehicles(),
      ]);
      setRecords(recordsData);
      setVehicles(vehiclesData);
    } catch (err) {
      console.error(err);
      setError('Error al obtener los registros de combustible y flota del servidor.');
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

  const totalCost = useMemo(
    () => filteredRecords.reduce((acc, r) => acc + r.cost, 0),
    [filteredRecords]
  );

  const totalLiters = useMemo(
    () => filteredRecords.reduce((acc, r) => acc + r.liters, 0),
    [filteredRecords]
  );

  const averageEfficiency = useMemo(
    () =>
      filteredRecords.length > 0
        ? filteredRecords.reduce((acc, r) => acc + (r.fuelEfficiency || 5.0), 0) / filteredRecords.length
        : 0,
    [filteredRecords]
  );

  const getVehicleLabel = useCallback(
    (vehicleId: string): string => {
      const v = vehicles.find((veh) => veh.id === vehicleId);
      return v ? `${v.brand} ${v.model} (${v.plate})` : 'Vehículo Desconocido';
    },
    [vehicles]
  );

  const createRecord = async (payload: FuelRecordPayload): Promise<void> => {
    await createFuelService(payload);
    await loadData();
  };

  const approveRecord = async (id: string): Promise<void> => {
    await updateFuelStatusService(id, 'APPROVED');
    await loadData();
  };

  const rejectRecord = async (id: string, reason: string): Promise<void> => {
    await updateFuelStatusService(id, 'REJECTED', reason);
    await loadData();
  };

  const removeRecord = async (id: string): Promise<void> => {
    await deleteFuelService(id);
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
    totalCost,
    totalLiters,
    averageEfficiency,
    getVehicleLabel,
    createRecord,
    approveRecord,
    rejectRecord,
    removeRecord,
    reload: loadData,
  };
};