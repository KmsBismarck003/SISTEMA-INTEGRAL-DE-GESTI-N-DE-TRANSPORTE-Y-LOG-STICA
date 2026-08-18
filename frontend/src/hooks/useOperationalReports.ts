import { useState, useEffect, useCallback } from 'react';
import { fetchOperationalReports } from '../api/analytics';
import type { OperationalReportsFilters } from '../api/analytics';

export const useOperationalReports = (initialFilters: OperationalReportsFilters = {}) => {
  const [filters, setFilters] = useState<OperationalReportsFilters>({
    year: '2026', // Default year based on current system time / data
    month: '',
    plant: '',
    vehicle_id: '',
    operator_id: '',
    route_id: '',
    status: '',
    incident: '',
    ...initialFilters
  });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchOperationalReports(filters);
      setData(res);
    } catch (err: any) {
      console.error('Error al cargar reportes operativos:', err);
      setError(err.response?.data?.detail || 'Error al conectar con el servicio de analítica');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateFilter = (key: keyof OperationalReportsFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      year: '2026',
      month: '',
      plant: '',
      vehicle_id: '',
      operator_id: '',
      route_id: '',
      status: '',
      incident: '',
    });
  };

  return {
    loading,
    error,
    data,
    filters,
    updateFilter,
    clearFilters,
    reload: loadData
  };
};
