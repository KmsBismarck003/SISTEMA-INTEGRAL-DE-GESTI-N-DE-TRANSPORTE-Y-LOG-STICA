import { useCallback, useEffect, useState } from 'react';
import { fetchVehicles } from '../services/vehicles.service';
import { fetchOperators } from '../services/operators.service';
import { fetchDeliveries } from '../services/deliveries.service';
import { fetchMaintenanceRecords } from '../services/maintenance.service';
import { fetchFuelRecords } from '../services/fuel.service';
import type { AlertItem, Delivery } from '../types';

export interface DashboardStats {
  totalVehicles: number;
  availableVehicles: number;
  maintenanceVehicles: number;
  totalOperators: number;
  activeOperators: number;
  activeDeliveries: number;
  pendingDeliveries: number;
  completedDeliveries: number;
  delayedDeliveries: number;
  totalDeliveries: number;
  incidentsCount: number;
  criticalMaintenances: number;
  fuelSpent: number;
  maintenanceSpent: number;
  totalSpent: number;
  alerts: AlertItem[];
}

const EMPTY_STATS: DashboardStats = {
  totalVehicles: 0,
  availableVehicles: 0,
  maintenanceVehicles: 0,
  totalOperators: 0,
  activeOperators: 0,
  activeDeliveries: 0,
  pendingDeliveries: 0,
  completedDeliveries: 0,
  delayedDeliveries: 0,
  totalDeliveries: 0,
  incidentsCount: 0,
  criticalMaintenances: 0,
  fuelSpent: 0,
  maintenanceSpent: 0,
  totalSpent: 0,
  alerts: [],
};

export const useDashboardStats = (role: 'ADMIN' | 'SUPERVISOR') => {
  const isSupervisor = role === 'SUPERVISOR';
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const [vehiclesRes, operatorsRes, deliveriesRes, maintRes, fuelRes] = await Promise.all([
        fetchVehicles(),
        fetchOperators(),
        fetchDeliveries(),
        fetchMaintenanceRecords(),
        isSupervisor ? Promise.resolve([]) : fetchFuelRecords(),
      ]);

      const vehicles = vehiclesRes || [];
      const operators = operatorsRes || [];
      const deliveries = deliveriesRes || [];
      const maintenances = maintRes || [];
      const fuelRecords = fuelRes || [];

      const totalVehicles = vehicles.length;
      const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE').length;
      const maintenanceVehicles = vehicles.filter((v) => v.status === 'MAINTENANCE').length;
      const totalOperators = operators.length;

      const totalDeliveries = deliveries.length;
      const activeDeliveries = deliveries.filter((d) => d.status === 'EN_RUTA').length;
      const pendingDeliveries = deliveries.filter((d) => d.status === 'PENDING').length;
      const completedDeliveries = deliveries.filter(
        (d) => d.status === 'ENTREGADO' || d.status === 'COMPLETADO'
      ).length;
      const delayedDeliveries = deliveries.filter((d) => d.delayMin > 0).length;
      const incidentsCount = deliveries.reduce(
        (sum, d) => sum + (d.incidents ? d.incidents.length : 0),
        0
      );

      const activeOpIds = new Set(
        deliveries.filter((d) => d.status === 'EN_RUTA').map((d) => d.operatorId)
      );
      const activeOperators = activeOpIds.size;

      const now = new Date();
      const criticalMaintenances = maintenances.filter(
        (m) => m.status === 'SCHEDULED' && new Date(m.nextMaintenanceDate) < now
      ).length;

      const fuelSpent = fuelRecords
        .filter((r) => r.status === 'APPROVED')
        .reduce((sum, r) => sum + (r.cost || 0), 0);
      const maintenanceSpent = maintenances
        .filter((m) => m.status === 'COMPLETED')
        .reduce((sum, r) => sum + (r.cost || 0), 0);
      const totalSpent = fuelSpent + maintenanceSpent;

      const newAlerts: AlertItem[] = [];

      if (maintenanceVehicles > 0) {
        newAlerts.push({
          id: 'v-maint',
          type: 'warning',
          message: isSupervisor
            ? `Hay ${maintenanceVehicles} vehículo(s) en taller / mantenimiento. No disponible(s) para nuevas entregas.`
            : `${maintenanceVehicles} vehículo(s) se encuentra(n) en mantenimiento actualmente.`,
          actionTab: isSupervisor ? 'vehiculos' : 'mantenimiento',
        });
      }

      if (criticalMaintenances > 0) {
        newAlerts.push({
          id: 'm-overdue',
          type: 'error',
          message: isSupervisor
            ? `¡Mantenimiento Vencido! ${criticalMaintenances} vehículo(s) requiere(n) ingreso urgente a taller.`
            : `¡Alerta! Hay ${criticalMaintenances} mantenimiento(s) programado(s) vencido(s) en taller.`,
          actionTab: 'mantenimiento',
        });
      }

      operators.forEach((op) => {
        if (op.licenseExpiry) {
          const expiryDate = new Date(op.licenseExpiry);
          const diffTime = expiryDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays < 0) {
            newAlerts.push({
              id: `op-exp-${op.id}`,
              type: 'error',
              message: isSupervisor
                ? `Licencia VENCIDA: ${op.name} (Venció hace ${Math.abs(diffDays)} días).`
                : `Licencia VENCIDA para operador: ${op.name} (Venció hace ${Math.abs(diffDays)} días).`,
              actionTab: 'operadores',
            });
          } else if (diffDays <= 30) {
            newAlerts.push({
              id: `op-near-${op.id}`,
              type: 'warning',
              message: isSupervisor
                ? `Licencia próxima a vencer: ${op.name} (Vence en ${diffDays} días).`
                : `Licencia próxima a vencer para operador: ${op.name} (Vence en ${diffDays} días).`,
              actionTab: 'operadores',
            });
          }
        }
      });

      deliveries.forEach((d) => {
        if (d.status === 'EN_RUTA' && d.delayMin > 0) {
          newAlerts.push({
            id: `del-delay-${d.id}`,
            type: isSupervisor ? 'error' : 'warning',
            message: isSupervisor
              ? `¡ENTREGA RETRASADA! El despacho ${d.deliveryCode} tiene un retraso de ${d.delayMin} min.`
              : `Despacho ${d.deliveryCode} presenta un retraso activo de ${d.delayMin} min (${d.delayReason || 'SIN CAUSA'}).`,
            actionTab: 'entregas',
          });
        }
      });

      deliveries.forEach((d) => {
        if (d.incidents && d.incidents.length > 0) {
          d.incidents.forEach((inc, index) => {
            newAlerts.push({
              id: `inc-${d.id}-${index}`,
              type: 'error',
              message: isSupervisor
                ? `INCIDENCIA en despacho ${d.deliveryCode}: ${inc.type} - "${inc.description}"`
                : `Incidencia registrada en ${d.deliveryCode}: ${inc.type} - "${inc.description}"`,
              actionTab: 'entregas',
            });
          });
        }
      });

      setDeliveries(deliveries);
      setStats({
        totalVehicles,
        availableVehicles,
        maintenanceVehicles,
        totalOperators,
        activeOperators,
        activeDeliveries,
        pendingDeliveries,
        completedDeliveries,
        delayedDeliveries,
        totalDeliveries,
        incidentsCount,
        criticalMaintenances,
        fuelSpent,
        maintenanceSpent,
        totalSpent,
        alerts: newAlerts,
      });
    } catch (err) {
      console.error('Error fetching dashboard stats', err);
    } finally {
      setLoading(false);
    }
  }, [isSupervisor]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, deliveries, reload: fetchStats };
};