export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  type: string;
  capacityKg: number;
  odometerKm: number;
  fuelType: string;
  status: string;
  branch?: string;
  active?: boolean;
  photos?: string[];
}

export interface VehiclePayload {
  plate: string;
  brand: string;
  model: string;
  year: number;
  type: string;
  capacityKg: number;
  odometerKm: number;
  fuelType: string;
  branch: string;
  status: string;
  active: boolean;
  photos?: string[];
}