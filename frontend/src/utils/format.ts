export const formatCurrency = (value: number, maximumFractionDigits = 2): string =>
  value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits });

export const formatCompactCurrency = (value: number): string =>
  value.toLocaleString('es-MX');

export const formatCompactNumber = (value: number, maximumFractionDigits = 1): string =>
  value.toLocaleString('es-MX', { maximumFractionDigits });

export const formatDate = (dateStr: string): string => {
  try {
    return new Date(dateStr).toLocaleDateString();
  } catch {
    return dateStr;
  }
};

export const formatShortDate = (dateStr: string): string => {
  try {
    return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
};

export const formatDateTime = (dateStr: string): string => {
  try {
    return new Date(dateStr).toLocaleString();
  } catch {
    return dateStr;
  }
};

export const formatTime = (dateStr: string): string => {
  try {
    return new Date(dateStr).toLocaleTimeString();
  } catch {
    return dateStr;
  }
};

export const formatOdometer = (value: number): string => `${Math.round(value / 1000)}k km`;

export const formatCapacity = (value: number): string => `${(value / 1000).toFixed(1)}t`;

export const formatTons = (value: number): string => `${(value / 1000).toFixed(1)}t`;

export const formatKm = (value: number): string => `${value.toLocaleString('es-MX')} km`;

export const toDateInputValue = (dateStr: string): string => (dateStr ? dateStr.substring(0, 10) : '');