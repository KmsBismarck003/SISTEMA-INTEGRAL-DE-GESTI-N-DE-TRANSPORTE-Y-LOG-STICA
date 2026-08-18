import api from '../api/axios';
import type { AuditLog } from '../types';

export const fetchAuditLogs = (): Promise<AuditLog[]> =>
  api.get<AuditLog[]>('/audit-logs').then((r) => r.data);

const auditService = {
  fetchAuditLogs,
};

export default auditService;