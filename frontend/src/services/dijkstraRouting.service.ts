import axios from 'axios';

const ANALYTICS_URL = import.meta.env.VITE_ANALYTICS_URL || 'http://localhost:8000';

const dijkstraApi = axios.create({
  baseURL: ANALYTICS_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach JWT token
dijkstraApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('siglog_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface DijkstraNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface DijkstraVehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  type: string;
}

export interface DijkstraOperator {
  id: string;
  name: string;
  licenseNumber: string;
}

export interface DijkstraAlternative {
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
  geometry?: string;
  provider: string;
  calculatedAt: string;
  totalScore: number;
  scoringFactors: {
    distanceScore: number;
    durationScore: number;
    predictedDurationMin: number;
    mlStatus: string;
    isMlUsed: boolean;
  };
}

export interface DijkstraRecommendation {
  id: string;
  origin: string;
  destination: string;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  alternatives: DijkstraAlternative[];
  selectedAlternativeIndex?: number;
  selectedRouteId?: string;
  vehicleId?: string;
  operatorId?: string;
  status: string; // PENDING, ACCEPTED, REJECTED
  calculatedAt: string;
  decisionTimestamp?: string;
  requestedBy: string;
  recommendationReason: string;
  criterio: string;
}

export const fetchDijkstraNodes = async (): Promise<DijkstraNode[]> => {
  const response = await dijkstraApi.get<DijkstraNode[]>('/api/analytics/routing/nodes');
  return response.data;
};

export const fetchDijkstraVehicles = async (): Promise<DijkstraVehicle[]> => {
  const response = await dijkstraApi.get<DijkstraVehicle[]>('/api/analytics/routing/vehicles');
  return response.data;
};

export const fetchDijkstraOperators = async (): Promise<DijkstraOperator[]> => {
  const response = await dijkstraApi.get<DijkstraOperator[]>('/api/analytics/routing/operators');
  return response.data;
};

export const calculateDijkstraRoutes = async (payload: {
  origin: string;
  destination: string;
  criterion: string;
  vehicleId?: string;
  operatorId?: string;
}): Promise<DijkstraRecommendation> => {
  const response = await dijkstraApi.post<DijkstraRecommendation>('/api/analytics/routing/calculate', payload);
  return response.data;
};

export const acceptDijkstraRecommendation = async (
  id: string,
  alternativeIndex: number
): Promise<DijkstraRecommendation> => {
  const response = await dijkstraApi.post<DijkstraRecommendation>(
    `/api/analytics/routing/recommendations/${id}/accept`,
    null,
    { params: { alternativeIndex } }
  );
  return response.data;
};

export const rejectDijkstraRecommendation = async (id: string): Promise<DijkstraRecommendation> => {
  const response = await dijkstraApi.post<DijkstraRecommendation>(`/api/analytics/routing/recommendations/${id}/reject`);
  return response.data;
};

export const getDijkstraHistory = async (): Promise<DijkstraRecommendation[]> => {
  const response = await dijkstraApi.get<DijkstraRecommendation[]>('/api/analytics/routing/history');
  return response.data;
};

const dijkstraRoutingService = {
  fetchDijkstraNodes,
  fetchDijkstraVehicles,
  fetchDijkstraOperators,
  calculateDijkstraRoutes,
  acceptDijkstraRecommendation,
  rejectDijkstraRecommendation,
  getDijkstraHistory,
};

export default dijkstraRoutingService;
