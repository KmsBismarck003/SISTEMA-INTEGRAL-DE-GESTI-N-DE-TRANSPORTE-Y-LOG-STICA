export type UserRole = 'ADMIN' | 'SUPERVISOR' | 'OPERATOR' | 'ANALYST';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  token: string;
  fullName?: string;
  phone?: string;
  branch?: string;
  employeeId?: string;
}

export interface LoginResponse {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  token: string;
  fullName?: string;
  phone?: string;
  branch?: string;
  employeeId?: string;
}