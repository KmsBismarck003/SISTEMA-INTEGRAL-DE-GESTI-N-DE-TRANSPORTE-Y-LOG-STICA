export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default';

const DELIVERY_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  EN_RUTA: 'En Ruta',
  ENTREGADO: 'Entregado',
  RETORNANDO: 'Retornando',
  COMPLETADO: 'Concluido',
  CANCELADO: 'Cancelado',
  REBOTADO: 'Rebotado',
};

const DELIVERY_VARIANTS: Record<string, BadgeVariant> = {
  PENDING: 'default',
  EN_RUTA: 'info',
  ENTREGADO: 'success',
  RETORNANDO: 'warning',
  COMPLETADO: 'success',
  CANCELADO: 'danger',
  REBOTADO: 'danger',
};

export const deliveryStatusLabel = (status: string): string => DELIVERY_LABELS[status] ?? status;

export const deliveryStatusVariant = (status: string): BadgeVariant => DELIVERY_VARIANTS[status] ?? 'default';

const VEHICLE_LABELS: Record<string, string> = {
  AVAILABLE: 'Disponible',
  IN_ROUTE: 'En Ruta',
  ACTIVE: 'En Ruta',
  MAINTENANCE: 'Mantenimiento',
  OUT_OF_SERVICE: 'Fuera de Servicio',
  INACTIVE: 'Inactivo',
};

const VEHICLE_VARIANTS: Record<string, BadgeVariant> = {
  AVAILABLE: 'success',
  IN_ROUTE: 'info',
  ACTIVE: 'info',
  MAINTENANCE: 'warning',
  OUT_OF_SERVICE: 'danger',
  INACTIVE: 'default',
};

export const vehicleStatusLabel = (status: string): string => VEHICLE_LABELS[status] ?? status;

export const vehicleStatusVariant = (status: string): BadgeVariant => VEHICLE_VARIANTS[status] ?? 'default';

const OPERATOR_LABELS: Record<string, string> = {
  AVAILABLE: 'Disponible',
  ACTIVE: 'En Ruta',
  SUSPENDED: 'Suspendido',
};

export const operatorStatusLabel = (status: string): string => OPERATOR_LABELS[status] ?? status;

export const operatorStatusVariant = (status: string): BadgeVariant =>
  status === 'AVAILABLE' ? 'success' : status === 'ACTIVE' ? 'info' : 'danger';

const MAINTENANCE_LABELS: Record<string, string> = {
  COMPLETED: 'COMPLETADO',
  SCHEDULED: 'PROGRAMADO',
};

export const maintenanceStatusLabel = (status: string): string => MAINTENANCE_LABELS[status] ?? status;

export const maintenanceStatusVariant = (status: string): BadgeVariant =>
  status === 'COMPLETED' ? 'success' : status === 'SCHEDULED' ? 'warning' : 'default';

export const maintenanceTypeLabel = (type: string): string => (type === 'PREVENTIVE' ? 'PREVENTIVO' : 'CORRECTIVO');

export const maintenanceTypeVariant = (type: string): BadgeVariant => (type === 'PREVENTIVE' ? 'info' : 'warning');

export const fuelStatusLabel = (status?: string): string =>
  status === 'APPROVED' ? 'Aprobado' : status === 'REJECTED' ? 'Rechazado' : 'Pendiente';

export const fuelStatusVariant = (status?: string): BadgeVariant =>
  status === 'APPROVED' ? 'success' : status === 'REJECTED' ? 'danger' : 'default';

export const auditActionVariant = (action: string): BadgeVariant => {
  if (action.includes('CREATE')) return 'success';
  if (action.includes('UPDATE')) return 'warning';
  if (action.includes('DELETE')) return 'danger';
  return 'default';
};

export const userRoleVariant = (role: string): BadgeVariant =>
  role === 'ADMIN' ? 'danger' : role === 'SUPERVISOR' ? 'warning' : role === 'ANALYST' ? 'info' : 'default';

export const isPowerUserRole = (role?: string): boolean => role === 'ADMIN' || role === 'SUPERVISOR';

export const isLicenseExpired = (expiryStr: string): boolean => {
  try {
    return new Date(expiryStr).getTime() < Date.now();
  } catch {
    return false;
  }
};

export const isOverdue = (status: string, dateStr: string): boolean =>
  status === 'SCHEDULED' && new Date(dateStr).getTime() < Date.now();