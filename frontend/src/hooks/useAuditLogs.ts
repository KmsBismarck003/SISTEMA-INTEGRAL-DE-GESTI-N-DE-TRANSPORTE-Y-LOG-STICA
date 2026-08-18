import { useCallback, useEffect, useState } from 'react';
import { fetchAuditLogs } from '../services/audit.service';
import type { AuditLog } from '../types';

export const useAuditLogs = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditLogs();
      setLogs(data);
      setFilteredLogs(data);
    } catch (err) {
      console.error(err);
      setError('Error al obtener la bitácora de auditoría del backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    let filtered = logs;

    if (search.trim() !== '') {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.username.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.changeDetails.toLowerCase().includes(q)
      );
    }

    if (entityFilter !== 'ALL') {
      filtered = filtered.filter((l) => l.entityName === entityFilter);
    }

    setFilteredLogs(filtered);
  }, [search, entityFilter, logs]);

  return {
    logs,
    filteredLogs,
    loading,
    error,
    search,
    setSearch,
    entityFilter,
    setEntityFilter,
    reload: loadLogs,
  };
};