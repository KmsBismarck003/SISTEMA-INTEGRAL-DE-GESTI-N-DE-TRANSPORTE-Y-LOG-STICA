import api from '../api/axios';
import type { FuelRecord, FuelRecordPayload } from '../types';

export const fetchFuelRecords = (): Promise<FuelRecord[]> =>
  api.get<FuelRecord[]>('/fuel').then((r) => r.data);

export const createFuelRecord = (payload: FuelRecordPayload): Promise<FuelRecord> =>
  api.post<FuelRecord>('/fuel', payload).then((r) => r.data);

export const updateFuelStatus = (id: string, status: string, rejectionReason?: string): Promise<FuelRecord> => {
  let query = `/fuel/${id}/status?status=${status}`;
  if (rejectionReason) {
    query += `&rejectionReason=${encodeURIComponent(rejectionReason)}`;
  }
  return api.put<FuelRecord>(query).then((r) => r.data);
};

export const deleteFuelRecord = (id: string): Promise<void> =>
  api.delete(`/fuel/${id}`).then(() => undefined);

const fuelService = {
  fetchFuelRecords,
  createFuelRecord,
  updateFuelStatus,
  deleteFuelRecord,
};

export default fuelService;