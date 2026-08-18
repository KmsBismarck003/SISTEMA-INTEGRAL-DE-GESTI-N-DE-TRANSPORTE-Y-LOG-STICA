import api from '../api/axios';

export interface RouteAlternative {
  routeId?: string;
  name: string;
  origin: string;
  destination: string;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  distanceKm: number;
  estimatedDurationMin: number;
  geometry: string;
  provider: string;
  calculatedAt: string;
  totalScore: number;
  scoringFactors: Record<string, any>;
}

export interface RouteRecommendation {
  id: string;
  deliveryId?: string;
  vehicleId?: string;
  operatorId?: string;
  origin: string;
  destination: string;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  alternatives: RouteAlternative[];
  selectedAlternativeIndex?: number;
  selectedRouteId?: string;
  status: string;
  calculatedAt: string;
  decisionTimestamp?: string;
  requestedBy: string;
  recommendationReason: string;
}

export const getRouteRecommendationsHistory = (): Promise<RouteRecommendation[]> =>
  api.get<RouteRecommendation[]>('/routing/history').then((r) => r.data);

export const getRouteRecommendationById = (id: string): Promise<RouteRecommendation> =>
  api.get<RouteRecommendation>(`/routing/recommendations/${id}`).then((r) => r.data);

export const requestRouteRecommendation = (payload: {
  origin: string;
  destination: string;
  deliveryId?: string;
  vehicleId?: string;
  operatorId?: string;
}): Promise<RouteRecommendation> =>
  api.post<RouteRecommendation>('/routing/recommend', payload).then((r) => r.data);

export const acceptRouteRecommendation = (id: string, alternativeIndex: number): Promise<RouteRecommendation> =>
  api.post<RouteRecommendation>(`/routing/recommendations/${id}/accept`, null, { params: { alternativeIndex } }).then((r) => r.data);

export const rejectRouteRecommendation = (id: string): Promise<RouteRecommendation> =>
  api.post<RouteRecommendation>(`/routing/recommendations/${id}/reject`).then((r) => r.data);

export const calculateRouteAlternativesOnly = (payload: {
  origin: string;
  destination: string;
  vehicleId?: string;
}): Promise<RouteAlternative[]> =>
  api.post<RouteAlternative[]>('/routing/calculate', payload).then((r) => r.data);

const routingService = {
  getRouteRecommendationsHistory,
  getRouteRecommendationById,
  requestRouteRecommendation,
  acceptRouteRecommendation,
  rejectRouteRecommendation,
  calculateRouteAlternativesOnly,
};

export default routingService;
