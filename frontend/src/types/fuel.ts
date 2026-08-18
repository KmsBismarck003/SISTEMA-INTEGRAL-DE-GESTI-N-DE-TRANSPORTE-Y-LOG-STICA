export interface FuelRecord {
  id: string;
  vehicleId: string;
  date: string;
  liters: number;
  cost: number;
  odometerKm: number;
  fuelType: string;
  gasStation: string;
  fuelEfficiency: number;
  operatorId?: string;
  ticketNumber?: string;
  ticketPhoto?: string;
  status?: string;
  rejectionReason?: string;
}

export interface FuelRecordPayload {
  vehicleId: string;
  liters: number;
  cost: number;
  odometerKm: number;
  fuelType: string;
  gasStation: string;
  ticketNumber?: string;
  ticketPhoto?: string;
  date: string;
}