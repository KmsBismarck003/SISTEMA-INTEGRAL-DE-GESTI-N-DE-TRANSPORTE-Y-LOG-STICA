import { useCallback, useEffect, useState } from 'react';
import {
  fetchRoutes,
  createRoute as createRouteService,
  updateRoute as updateRouteService,
  deleteRoute as deleteRouteService,
} from '../services/routes.service';
import type { Route, RoutePayload } from '../types';

export const useRoutes = () => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [filteredRoutes, setFilteredRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRoutes();
      setRoutes(data);
      setFilteredRoutes(data);
    } catch (err) {
      console.error(err);
      setError('Error al conectar con la base de datos de rutas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  useEffect(() => {
    if (search.trim() === '') {
      setFilteredRoutes(routes);
    } else {
      const q = search.toLowerCase();
      setFilteredRoutes(
        routes.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.origin.toLowerCase().includes(q) ||
            r.destination.toLowerCase().includes(q)
        )
      );
    }
  }, [search, routes]);

  const createRoute = async (payload: RoutePayload): Promise<void> => {
    await createRouteService(payload);
    await loadRoutes();
  };

  const updateRoute = async (id: string, payload: RoutePayload): Promise<void> => {
    await updateRouteService(id, payload);
    await loadRoutes();
  };

  const removeRoute = async (id: string): Promise<void> => {
    await deleteRouteService(id);
    await loadRoutes();
  };

  return {
    routes,
    filteredRoutes,
    loading,
    error,
    search,
    setSearch,
    createRoute,
    updateRoute,
    removeRoute,
    reload: loadRoutes,
  };
};