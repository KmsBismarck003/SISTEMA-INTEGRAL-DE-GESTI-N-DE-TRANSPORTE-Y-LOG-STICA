import api from '../api/axios';
import type { Client, ClientPayload } from '../types';

export const fetchClients = (): Promise<Client[]> =>
  api.get<Client[]>('/clients').then((r) => r.data || []);

export const createClient = (payload: ClientPayload): Promise<Client> =>
  api.post<Client>('/clients', payload).then((r) => r.data);

export const updateClient = (id: string, payload: ClientPayload): Promise<Client> =>
  api.put<Client>(`/clients/${id}`, payload).then((r) => r.data);

export const deleteClient = (id: string): Promise<void> =>
  api.delete(`/clients/${id}`).then(() => undefined);

const clientsService = {
  fetchClients,
  createClient,
  updateClient,
  deleteClient,
};

export default clientsService;