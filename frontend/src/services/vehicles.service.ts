import api from '../api/axios';
import type { Vehicle, VehiclePayload } from '../types';

export const fetchVehicles = (): Promise<Vehicle[]> =>
  api.get<Vehicle[]>('/vehicles').then((r) => r.data);

export const createVehicle = (payload: VehiclePayload): Promise<Vehicle> =>
  api.post<Vehicle>('/vehicles', payload).then((r) => r.data);

export const updateVehicle = (id: string, payload: VehiclePayload): Promise<Vehicle> =>
  api.put<Vehicle>(`/vehicles/${id}`, payload).then((r) => r.data);

export const updateVehicleStatus = (id: string, status: string): Promise<Vehicle> =>
  api.put<Vehicle>(`/vehicles/${id}/status?status=${status}`).then((r) => r.data);

export const updateVehicleOdometer = (id: string, odometerKm: number): Promise<Vehicle> =>
  api.put<Vehicle>(`/vehicles/${id}/odometer?odometerKm=${odometerKm}`).then((r) => r.data);

export const deleteVehicle = (id: string): Promise<void> =>
  api.delete(`/vehicles/${id}`).then(() => undefined);

const vehiclesService = {
  fetchVehicles,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
  updateVehicleOdometer,
  deleteVehicle,
};

export default vehiclesService;