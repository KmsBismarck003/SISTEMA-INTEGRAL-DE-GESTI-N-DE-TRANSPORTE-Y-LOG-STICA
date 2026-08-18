import { useCallback, useEffect, useState } from 'react';
import {
  fetchUsers,
  registerUser,
  updateUser as updateUserService,
  toggleUserActive as toggleUserActiveService,
} from '../services/users.service';
import { fetchOperators } from '../services/operators.service';
import { linkOperatorUser, unlinkOperatorUser } from '../services/operators.service';
import type { Operator, RegisterUserPayload, UpdateUserPayload, User } from '../types';

export const useUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError('Error al obtener la lista de usuarios del backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLinkedOperators = useCallback(async () => {
    try {
      const data = await fetchOperators();
      setOperators(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchAllUsers();
    fetchLinkedOperators();
  }, [fetchAllUsers, fetchLinkedOperators]);

  const linkedOperatorFor = useCallback(
    (user: User): Operator | null => operators.find((o) => o.userId === user.id) || null,
    [operators]
  );

  const handleLinkOperator = async (user: User, operatorId: string): Promise<void> => {
    if (operatorId) {
      await linkOperatorUser(operatorId, user.id);
    } else {
      const linked = linkedOperatorFor(user);
      if (linked) {
        await unlinkOperatorUser(linked.id);
      }
    }
    await fetchLinkedOperators();
  };

  const handleRegister = async (payload: RegisterUserPayload): Promise<void> => {
    await registerUser(payload);
    await fetchAllUsers();
  };

  const handleUpdate = async (id: string, payload: UpdateUserPayload): Promise<void> => {
    await updateUserService(id, payload);
    await fetchAllUsers();
  };

  const handleToggleActive = async (userId: string): Promise<void> => {
    await toggleUserActiveService(userId);
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)));
  };

  return {
    users,
    operators,
    loading,
    error,
    linkedOperatorFor,
    linkOperator: handleLinkOperator,
    registerUser: handleRegister,
    updateUser: handleUpdate,
    toggleActive: handleToggleActive,
    reload: fetchAllUsers,
  };
};