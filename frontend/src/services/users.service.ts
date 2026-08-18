import api from '../api/axios';
import type { User, RegisterUserPayload, UpdateUserPayload } from '../types';

export const fetchUsers = (): Promise<User[]> =>
  api.get<User[]>('/users').then((r) => r.data);

export const registerUser = (payload: RegisterUserPayload): Promise<User> =>
  api.post<User>('/auth/register', payload).then((r) => r.data);

export const updateUser = (id: string, payload: UpdateUserPayload): Promise<User> =>
  api.put<User>(`/users/${id}`, payload).then((r) => r.data);

export const toggleUserActive = (id: string): Promise<User> =>
  api.put<User>(`/users/${id}/toggle`).then((r) => r.data);

const usersService = {
  fetchUsers,
  registerUser,
  updateUser,
  toggleUserActive,
};

export default usersService;