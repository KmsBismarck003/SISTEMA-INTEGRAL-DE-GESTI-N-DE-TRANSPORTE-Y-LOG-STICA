import { useCallback, useEffect, useState } from 'react';
import { fetchDeliveries } from '../services/deliveries.service';
import { fetchFuelRecords } from '../services/fuel.service';
import { fetchMaintenanceRecords } from '../services/maintenance.service';

export interface AnalystStats {
  totalDeliveries: number;
  completed: number;
  delayed: number;
  incidents: number;
  fuelSpent: number;
  maintSpent: number;
}

const EMPTY_STATS: AnalystStats = {
  totalDeliveries: 0,
  completed: 0,
  delayed: 0,
  incidents: 0,
  fuelSpent: 0,
  maintSpent: 0,
};

export const useAnalystStats = () => {
  const [stats, setStats] = useState<AnalystStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [deliveries, fuelRecords, maintenances] = await Promise.all([
        fetchDeliveries(),
        fetchFuelRecords(),
        fetchMaintenanceRecords(),
      ]);

      setStats({
        totalDeliveries: deliveries.length,
        completed: deliveries.filter(
          (d) => d.status === 'ENTREGADO' || d.status === 'COMPLETADO'
        ).length,
        delayed: deliveries.filter((d) => d.delayMin > 0).length,
        incidents: deliveries.reduce(
          (sum, d) => sum + (d.incidents ? d.incidents.length : 0),
          0
        ),
        fuelSpent: fuelRecords
          .filter((r) => r.status === 'APPROVED')
          .reduce((sum, r) => sum + (r.cost || 0), 0),
        maintSpent: maintenances
          .filter((m) => m.status === 'COMPLETED')
          .reduce((sum, m) => sum + (m.cost || 0), 0),
      });
    } catch (err) {
      console.error('Error al cargar resumen analítico:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, loading, reload: load };
};