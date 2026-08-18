import { useCallback, useEffect, useState } from 'react';
import {
  fetchPlants,
  createPlant as createPlantService,
  updatePlant as updatePlantService,
  deletePlant as deletePlantService,
} from '../services/plants.service';
import type { Plant, PlantPayload } from '../types';

export const usePlants = () => {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [filteredPlants, setFilteredPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');

  const loadPlants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlants();
      setPlants(data);
      setFilteredPlants(data);
    } catch (err) {
      console.error(err);
      setError('Error al conectar con la base de datos de plantas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlants();
  }, [loadPlants]);

  useEffect(() => {
    if (search.trim() === '') {
      setFilteredPlants(plants);
    } else {
      const q = search.toLowerCase();
      setFilteredPlants(
        plants.filter(
          (p) =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.code || '').toLowerCase().includes(q) ||
            (p.city || '').toLowerCase().includes(q) ||
            (p.state || '').toLowerCase().includes(q) ||
            (p.address || '').toLowerCase().includes(q)
        )
      );
    }
  }, [search, plants]);

  const createPlant = async (payload: PlantPayload): Promise<void> => {
    await createPlantService(payload);
    await loadPlants();
  };

  const updatePlant = async (id: string, payload: PlantPayload): Promise<void> => {
    await updatePlantService(id, payload);
    await loadPlants();
  };

  const removePlant = async (id: string): Promise<void> => {
    await deletePlantService(id);
    await loadPlants();
  };

  return {
    plants,
    filteredPlants,
    loading,
    error,
    search,
    setSearch,
    createPlant,
    updatePlant,
    removePlant,
    reload: loadPlants,
  };
};
