import api from '../api/axios';
import type { Route, RoutePayload } from '../types';

export interface RouteCalculationResponse {
  distanceKm: number;
  estimatedDurationMin: number;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  geometry: string;
  routingProvider: string;
}

export const fetchRoutes = (): Promise<Route[]> =>
  api.get<Route[]>('/routes').then((r) => r.data);

export const createRoute = (payload: RoutePayload): Promise<Route> =>
  api.post<Route>('/routes', payload).then((r) => r.data);

export const updateRoute = (id: string, payload: RoutePayload): Promise<Route> =>
  api.put<Route>(`/routes/${id}`, payload).then((r) => r.data);

export const deleteRoute = (id: string): Promise<void> =>
  api.delete(`/routes/${id}`).then(() => undefined);

export const calculateRoute = (params: {
  origin?: string;
  destination?: string;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
}): Promise<RouteCalculationResponse> =>
  api.get<RouteCalculationResponse>('/routes/calculate', { params }).then((r) => r.data);

export const geocodeAddress = (address: string): Promise<{ lat: number; lng: number; displayName: string }> =>
  api.get<{ lat: number; lng: number; displayName: string }>('/routes/geocode', { params: { address } }).then((r) => r.data);

export const reverseGeocodeAddress = (lat: number, lng: number): Promise<{ lat: number; lng: number; displayName: string }> =>
  api.get<{ lat: number; lng: number; displayName: string }>('/routes/reverse-geocode', { params: { lat, lng } }).then((r) => r.data);

export const recommendRoute = (origin: string, destination: string): Promise<any> =>
  api.get<any>('/routes/recommend', { params: { origin, destination } }).then((r) => r.data);

const routesService = {
  fetchRoutes,
  createRoute,
  updateRoute,
  deleteRoute,
  calculateRoute,
  geocodeAddress,
  reverseGeocodeAddress,
  recommendRoute,
};


export default routesService;