import api from '../api/axios';
import type { Operator, OperatorPayload } from '../types';

export const fetchOperators = (): Promise<Operator[]> =>
  api.get<Operator[]>('/operators').then((r) => r.data);

export const createOperator = (payload: OperatorPayload): Promise<Operator> =>
  api.post<Operator>('/operators', payload).then((r) => r.data);

export const updateOperator = (id: string, payload: OperatorPayload): Promise<Operator> =>
  api.put<Operator>(`/operators/${id}`, payload).then((r) => r.data);

export const updateOperatorStatus = (id: string, status: string): Promise<Operator> =>
  api.put<Operator>(`/operators/${id}/status?status=${status}`).then((r) => r.data);

export const linkOperatorUser = (operatorId: string, userId: string): Promise<Operator> =>
  api.put<Operator>(`/operators/${operatorId}/link-user`, undefined, {
    params: { userId },
  }).then((r) => r.data);

export const unlinkOperatorUser = (operatorId: string): Promise<Operator> =>
  api.put<Operator>(`/operators/${operatorId}/unlink-user`).then((r) => r.data);

export const deleteOperator = (id: string): Promise<void> =>
  api.delete(`/operators/${id}`).then(() => undefined);

const operatorsService = {
  fetchOperators,
  createOperator,
  updateOperator,
  updateOperatorStatus,
  linkOperatorUser,
  unlinkOperatorUser,
  deleteOperator,
};

export default operatorsService;