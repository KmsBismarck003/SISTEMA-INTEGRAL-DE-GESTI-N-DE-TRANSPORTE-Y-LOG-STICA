import { useCallback, useEffect, useState } from 'react';
import {
  fetchClients,
  createClient as createClientService,
  updateClient as updateClientService,
  deleteClient as deleteClientService,
} from '../services/clients.service';
import type { Client, ClientPayload } from '../types';

export const useClients = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchClients();
      setClients(data);
      setFilteredClients(data);
    } catch (err) {
      console.error(err);
      setError('Error al conectar con la base de datos de clientes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    if (search.trim() === '') {
      setFilteredClients(clients);
    } else {
      const q = search.toLowerCase();
      setFilteredClients(
        clients.filter(
          (c) =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q) ||
            (c.contactName || '').toLowerCase().includes(q) ||
            (c.documentId || '').toLowerCase().includes(q) ||
            (c.address &&
              ((c.address.street || '').toLowerCase().includes(q) ||
                (c.address.city || '').toLowerCase().includes(q) ||
                (c.address.state || '').toLowerCase().includes(q)))
        )
      );
    }
  }, [search, clients]);

  const createClient = async (payload: ClientPayload): Promise<void> => {
    await createClientService(payload);
    await loadClients();
  };

  const updateClient = async (id: string, payload: ClientPayload): Promise<void> => {
    await updateClientService(id, payload);
    await loadClients();
  };

  const removeClient = async (id: string): Promise<void> => {
    await deleteClientService(id);
    await loadClients();
  };

  return {
    clients,
    filteredClients,
    loading,
    error,
    search,
    setSearch,
    createClient,
    updateClient,
    removeClient,
    reload: loadClients,
  };
};