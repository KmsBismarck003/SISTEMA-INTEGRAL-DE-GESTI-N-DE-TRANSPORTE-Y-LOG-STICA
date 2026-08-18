import api from '../api/axios';
import type { MaintenanceRecord, MaintenancePayload } from '../types';

export const fetchMaintenanceRecords = (): Promise<MaintenanceRecord[]> =>
  api.get<MaintenanceRecord[]>('/maintenance').then((r) => r.data);

export const createMaintenanceRecord = (payload: MaintenancePayload): Promise<MaintenanceRecord> =>
  api.post<MaintenanceRecord>('/maintenance', payload).then((r) => r.data);

export const updateMaintenanceStatus = (id: string, status: string, notes?: string): Promise<MaintenanceRecord> => {
  let url = `/maintenance/${id}/status?status=${status}`;
  if (notes) {
    url += `&notes=${encodeURIComponent(notes)}`;
  }
  return api.put<MaintenanceRecord>(url).then((r) => r.data);
};

export const deleteMaintenanceRecord = (id: string): Promise<void> =>
  api.delete(`/maintenance/${id}`).then(() => undefined);

export const fetchMaintenanceByVehicle = (vehicleId: string): Promise<MaintenanceRecord[]> =>
  api.get<MaintenanceRecord[]>(`/maintenance/vehicle/${vehicleId}`).then((r) => r.data);

const maintenanceService = {
  fetchMaintenanceRecords,
  createMaintenanceRecord,
  updateMaintenanceStatus,
  deleteMaintenanceRecord,
  fetchMaintenanceByVehicle,
};

export default maintenanceService;