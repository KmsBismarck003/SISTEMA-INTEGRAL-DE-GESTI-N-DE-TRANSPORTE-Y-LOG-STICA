import api from '../api/axios';
import type { AuthUser, LoginResponse } from '../types';

export const login = async (username: string, password: string): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>('/auth/login', { username, password });
  return response.data;
};

const TOKEN_KEY = 'siglog_token';
const USER_KEY = 'siglog_user';

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = (): AuthUser | null => {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

export const persistAuth = (user: AuthUser): void => {
  const { token, ...rest } = user;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(rest));
};

export const clearStoredAuth = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const authService = {
  login,
  getStoredToken,
  getStoredUser,
  persistAuth,
  clearStoredAuth,
};

export default authService;