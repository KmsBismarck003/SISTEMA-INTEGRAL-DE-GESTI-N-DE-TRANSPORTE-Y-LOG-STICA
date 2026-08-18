export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  type: string;
  date: string;
  odometerKm: number;
  description: string;
  cost: number;
  provider: string;
  nextMaintenanceDate: string;
  status: string;
  notes?: string;
}

export interface MaintenancePayload {
  vehicleId: string;
  type: string;
  odometerKm: number;
  description: string;
  cost: number;
  provider: string;
  nextMaintenanceDate: string;
  status: string;
  date: string;
  notes?: string;
}