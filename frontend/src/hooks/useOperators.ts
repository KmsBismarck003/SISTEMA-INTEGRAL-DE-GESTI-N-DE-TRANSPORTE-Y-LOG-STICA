import { useCallback, useEffect, useState } from 'react';
import {
  fetchOperators,
  createOperator as createOperatorService,
  updateOperator as updateOperatorService,
  updateOperatorStatus as updateOperatorStatusService,
  deleteOperator as deleteOperatorService,
} from '../services/operators.service';
import type { Operator, OperatorPayload } from '../types';

export const useOperators = () => {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [filteredOperators, setFilteredOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadOperators = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOperators();
      setOperators(data);
      setFilteredOperators(data);
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar la nómina de operadores del servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOperators();
  }, [loadOperators]);

  useEffect(() => {
    let filtered = operators;

    if (search.trim() !== '') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.documentId.toLowerCase().includes(q) ||
          o.licenseNumber.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter((o) => o.status === statusFilter);
    }

    setFilteredOperators(filtered);
  }, [search, statusFilter, operators]);

  const createOperator = async (payload: OperatorPayload): Promise<void> => {
    await createOperatorService(payload);
    await loadOperators();
  };

  const updateOperator = async (id: string, payload: OperatorPayload): Promise<void> => {
    await updateOperatorService(id, payload);
    await loadOperators();
  };

  const updateStatus = async (id: string, status: string): Promise<void> => {
    await updateOperatorStatusService(id, status);
    await loadOperators();
  };

  const removeOperator = async (id: string): Promise<void> => {
    await deleteOperatorService(id);
    await loadOperators();
  };

  return {
    operators,
    filteredOperators,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createOperator,
    updateOperator,
    updateStatus,
    removeOperator,
    reload: loadOperators,
  };
};