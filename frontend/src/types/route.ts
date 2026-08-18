export interface Route {
  id: string;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estimatedDurationMin: number;
  active: boolean;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  geometry?: string;
  routingProvider?: string;
}

export interface RoutePayload {
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estimatedDurationMin: number;
  active: boolean;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  geometry?: string;
  routingProvider?: string;
}