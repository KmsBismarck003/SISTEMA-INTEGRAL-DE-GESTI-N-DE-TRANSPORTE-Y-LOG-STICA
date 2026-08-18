export interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  active: boolean;
  fullName?: string;
  phone?: string;
  branch?: string;
  employeeId?: string;
  createdAt: string;
}

export interface RegisterUserPayload {
  username: string;
  email: string;
  password: string;
  role: string;
  fullName?: string;
  phone?: string;
  branch?: string;
  employeeId?: string;
  active: boolean;
}

export interface UpdateUserPayload {
  email: string;
  role: string;
  fullName?: string;
  phone?: string;
  branch?: string;
  employeeId?: string;
  password?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  action: string;
  entityName: string;
  entityId: string;
  changeDetails: string;
  timestamp: string;
}

export interface AlertItem {
  id: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  actionTab: string;
}