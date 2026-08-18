import axios from 'axios';

const ANALYTICS_URL = import.meta.env.VITE_ANALYTICS_URL || 'http://localhost:8000';

const analyticsApi = axios.create({
  baseURL: ANALYTICS_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the backend JWT so the analytics service can authenticate requests.
analyticsApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('siglog_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface KMeansCentroid {
  cluster: number;
  capacityKg: number;
  odometerKm: number;
  fuelEfficiency: number;
}

export interface KMeansPoint {
  id: string;
  plate: string;
  label: string;
  capacityKg: number;
  odometerKm: number;
  fuelEfficiency: number;
  cluster: number;
}

export interface KMeansResponse {
  points: KMeansPoint[];
  centroids: KMeansCentroid[];
  features: string[];
  cluster_labels: string[];
}

export interface RouteKMeansPoint {
  id: string;
  name: string;
  label: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estimatedDurationMin: number;
  avgDelayMin: number;
  tripsCount: number;
  cluster: number;
}

export interface RouteKMeansCentroid {
  cluster: number;
  distanceKm: number;
  estimatedDurationMin: number;
  avgDelayMin: number;
  tripsCount: number;
}

export interface RouteKMeansResponse {
  points: RouteKMeansPoint[];
  centroids: RouteKMeansCentroid[];
  features: string[];
  cluster_labels: string[];
}

export interface PCAPoint {
  id: string;
  plate: string;
  label: string;
  x: number;
  y: number;
  capacityKg: number;
  odometerKm: number;
  fuelEfficiency: number;
  ageYears: number;
}

export interface PCALoading {
  pc1: number;
  pc2: number;
}

export interface PCAResponse {
  points: PCAPoint[];
  explained_variance: number[];
  loadings: Record<string, PCALoading>;
}

export interface PredictionResponse {
  predictedDelayMin: number;
}

export interface TrainResponse {
  success: boolean;
  message: string;
}

export interface FuelDiagnosticVehicle {
  id: string;
  plate: string;
  label: string;
  brand: string;
  model: string;
  type: string;
  odometerKm: number;
  fuelEfficiency: number | null;
  groupAvgEfficiency: number | null;
  deviation: number | null;
  maintCost: number;
  maintCount: number;
  ageYears: number;
  riskScore: number | null;
  riskLevel: 'CRITICO' | 'MEDIO' | 'BAJO' | 'SIN_DATOS';
  suggestedAction: string;
  status: string;
}

export interface FuelDiagnosticsStats {
  total_vehicles: number;
  critical_count: number;
  warning_count: number;
  avg_efficiency: number;
  anomalous_count: number;
  without_data: number;
}

export interface FuelDiagnosticsResponse {
  vehicles: FuelDiagnosticVehicle[];
  stats: FuelDiagnosticsStats;
}

export const fetchKMeans = async (nClusters: number = 3): Promise<KMeansResponse> => {
  const response = await analyticsApi.get<KMeansResponse>(`/api/analytics/kmeans?n_clusters=${nClusters}`);
  return response.data;
};

export const fetchRouteKMeans = async (nClusters: number = 3): Promise<RouteKMeansResponse> => {
  const response = await analyticsApi.get<RouteKMeansResponse>(`/api/analytics/routes-kmeans?n_clusters=${nClusters}`);
  return response.data;
};

export const fetchPCA = async (): Promise<PCAResponse> => {
  const response = await analyticsApi.get<PCAResponse>('/api/analytics/pca');
  return response.data;
};

export const predictDelay = async (
  routeId: string,
  scheduledTime: string,
  estimatedDurationMin: number
): Promise<PredictionResponse> => {
  const response = await analyticsApi.post<PredictionResponse>('/api/analytics/predict-delay', {
    routeId,
    scheduledTime,
    estimatedDurationMin,
  });
  return response.data;
};

export const trainModel = async (): Promise<TrainResponse> => {
  const response = await analyticsApi.post<TrainResponse>('/api/analytics/train');
  return response.data;
};

export const fetchFuelDiagnostics = async (): Promise<FuelDiagnosticsResponse> => {
  const response = await analyticsApi.get<FuelDiagnosticsResponse>('/api/analytics/fuel-diagnostics');
  return response.data;
};

export interface MaintenancePredictionVehicle {
  id: string;
  plate: string;
  label: string;
  odometerKm: number;
  ageYears: number;
  predictedCost: number;
  actualCost: number;
  deviation: number;
}

export interface MaintenancePredictionResponse {
  r2_score: number;
  coefficients: {
    odometer: number;
    age: number;
  } | null;
  intercept: number;
  model_trained: boolean;
  single_prediction: number | null;
  dataset_size: number;
  reason: string | null;
  mae: number | null;
  predictions: MaintenancePredictionVehicle[];
}

export const fetchMaintenancePrediction = async (
  odometer?: number,
  age?: number
): Promise<MaintenancePredictionResponse> => {
  let url = '/api/analytics/maintenance-prediction';
  const params = [];
  if (odometer !== undefined) params.push(`odometer=${odometer}`);
  if (age !== undefined) params.push(`age=${age}`);
  if (params.length > 0) url += `?${params.join('&')}`;
  const response = await analyticsApi.get<MaintenancePredictionResponse>(url);
  return response.data;
};

export interface OperationalReportsFilters {
  year?: number | string;
  month?: number | string;
  plant?: string;
  vehicle_id?: string;
  operator_id?: string;
  route_id?: string;
  status?: string;
  incident?: string;
}

export const fetchOperationalReports = async (
  filters: OperationalReportsFilters = {}
): Promise<any> => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      params.append(key, val.toString());
    }
  });
  const queryStr = params.toString() ? `?${params.toString()}` : '';
  const response = await analyticsApi.get<any>(`/api/analytics/operational-reports${queryStr}`);
  return response.data;
};

export default {
  fetchKMeans,
  fetchRouteKMeans,
  fetchPCA,
  predictDelay,
  trainModel,
  fetchFuelDiagnostics,
  fetchMaintenancePrediction,
  fetchOperationalReports,
};