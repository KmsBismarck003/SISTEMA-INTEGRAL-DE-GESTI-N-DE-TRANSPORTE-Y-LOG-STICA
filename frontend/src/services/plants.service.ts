import api from '../api/axios';
import type { Plant, PlantPayload } from '../types';

export const fetchPlants = (): Promise<Plant[]> =>
  api.get<Plant[]>('/plants').then((r) => r.data || []);

export const createPlant = (payload: PlantPayload): Promise<Plant> =>
  api.post<Plant>('/plants', payload).then((r) => r.data);

export const updatePlant = (id: string, payload: PlantPayload): Promise<Plant> =>
  api.put<Plant>(`/plants/${id}`, payload).then((r) => r.data);

export const deletePlant = (id: string): Promise<void> =>
  api.delete(`/plants/${id}`).then(() => undefined);

const plantsService = {
  fetchPlants,
  createPlant,
  updatePlant,
  deletePlant,
};

export default plantsService;
