import api from '../api/axios';
import type { Delivery, DeliveryPayload, DeliveryConfirmationPayload, IncidentPayload, TimelineEvent } from '../types';

export const fetchDeliveries = (): Promise<Delivery[]> =>
  api.get<Delivery[]>('/deliveries').then((r) => r.data);

export const createDelivery = (payload: DeliveryPayload): Promise<Delivery> =>
  api.post<Delivery>('/deliveries', payload).then((r) => r.data);

export const updateDeliveryStatus = (id: string, status: string, incident?: string): Promise<Delivery> => {
  let query = `/deliveries/${id}/status?status=${status}`;
  if (incident) {
    query += `&incident=${encodeURIComponent(incident)}`;
  }
  return api.put<Delivery>(query).then((r) => r.data);
};

export const confirmDelivery = (id: string, payload: DeliveryConfirmationPayload): Promise<Delivery> =>
  api.put<Delivery>(`/deliveries/${id}/confirm`, payload).then((r) => r.data);

export const reportDeliveryIncident = (id: string, payload: IncidentPayload): Promise<Delivery> =>
  api.post<Delivery>(`/deliveries/${id}/incidents`, payload).then((r) => r.data);

export const fetchDeliveryTimeline = (id: string): Promise<TimelineEvent[]> =>
  api.get<TimelineEvent[]>(`/deliveries/${id}/timeline`).then((r) => r.data);

const deliveriesService = {
  fetchDeliveries,
  createDelivery,
  updateDeliveryStatus,
  confirmDelivery,
  reportDeliveryIncident,
  fetchDeliveryTimeline,
};

export default deliveriesService;