import { useCallback, useEffect, useState } from 'react';
import { fetchDeliveries } from '../services/deliveries.service';
import { fetchRoutes } from '../services/routes.service';
import { fetchVehicles } from '../services/vehicles.service';
import { fetchOperators } from '../services/operators.service';
import { fetchFuelRecords } from '../services/fuel.service';
import { fetchMaintenanceRecords } from '../services/maintenance.service';
import type { Delivery, FuelRecord, MaintenanceRecord, Operator, Route, Vehicle } from '../types';

export interface DemandItem {
  name: string;
  count: number;
}

export const useKPIReports = () => {
  const [rawDeliveries, setRawDeliveries] = useState<Delivery[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [rawFuelRecords, setRawFuelRecords] = useState<FuelRecord[]>([]);
  const [rawMaintenanceRecords, setRawMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Date Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [delData, routeData, vehData, opData, fuelData, maintData] = await Promise.all([
        fetchDeliveries(),
        fetchRoutes(),
        fetchVehicles(),
        fetchOperators(),
        fetchFuelRecords(),
        fetchMaintenanceRecords(),
      ]);
      setRawDeliveries(delData || []);
      setRoutes(routeData || []);
      setVehicles(vehData || []);
      setOperators(opData || []);
      setRawFuelRecords(fuelData || []);
      setRawMaintenanceRecords(maintData || []);
    } catch (err) {
      console.error('Error al cargar datos para reportes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Filtered lists mapped to original names so rest of code works transparently
  const deliveries = rawDeliveries.filter((d) => {
    if (startDate && d.date.substring(0, 10) < startDate) return false;
    if (endDate && d.date.substring(0, 10) > endDate) return false;
    return true;
  });

  const fuelRecords = rawFuelRecords.filter((fr) => {
    if (!fr.date) return true;
    if (startDate && fr.date.substring(0, 10) < startDate) return false;
    if (endDate && fr.date.substring(0, 10) > endDate) return false;
    return true;
  });

  const maintenanceRecords = rawMaintenanceRecords.filter((mr) => {
    if (!mr.date) return true;
    if (startDate && mr.date.substring(0, 10) < startDate) return false;
    if (endDate && mr.date.substring(0, 10) > endDate) return false;
    return true;
  });

  // --- GENERAL CALCULATIONS ---
  const totalDeliveries = deliveries.length;
  const completedDeliveries = deliveries.filter((d) => d.status === 'ENTREGADO' || d.status === 'COMPLETADO');
  const totalCompleted = completedDeliveries.length;
  const delayedCompleted = completedDeliveries.filter((d) => d.delayMin > 0).length;
  const cancelledDeliveries = deliveries.filter((d) => d.status === 'CANCELADO' || d.status === 'REBOTADO').length;

  const onTimeRate = totalCompleted > 0 ? ((totalCompleted - delayedCompleted) / totalCompleted) * 100 : null;
  const averageDelay =
    totalCompleted > 0
      ? completedDeliveries.reduce((acc, d) => acc + (d.delayMin || 0), 0) / totalCompleted
      : 0;

  const totalFuelCost = fuelRecords
    .filter((r) => r.status === 'APPROVED')
    .reduce((sum, r) => sum + (r.cost || 0), 0);
  const totalMaintCost = maintenanceRecords
    .filter((m) => m.status === 'COMPLETED')
    .reduce((sum, r) => sum + (r.cost || 0), 0);
  const totalOperativeCost = totalFuelCost + totalMaintCost;

  // --- 1. ROUTE CALCULATIONS ---
  // Rutas más utilizadas (con número de envíos)
  const routeShipmentsCount = deliveries.reduce((acc, d) => {
    acc[d.routeId] = (acc[d.routeId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topRoutes = Object.entries(routeShipmentsCount)
    .map(([rId, count]) => {
      const r = routes.find((rt) => rt.id === rId);
      return {
        id: rId,
        name: r ? r.name : 'Ruta Desconocida',
        origin: r ? r.origin : '',
        destination: r ? r.destination : '',
        count,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Rutas con más retraso promedio (entregas finalizadas)
  const routeDelays = deliveries.reduce((acc, d) => {
    if (d.status === 'ENTREGADO' || d.status === 'COMPLETADO') {
      if (!acc[d.routeId]) acc[d.routeId] = { totalDelay: 0, count: 0 };
      acc[d.routeId].totalDelay += d.delayMin || 0;
      acc[d.routeId].count += 1;
    }
    return acc;
  }, {} as Record<string, { totalDelay: number; count: number }>);

  const mostDelayedRoutes = Object.entries(routeDelays)
    .map(([rId, data]) => {
      const r = routes.find((rt) => rt.id === rId);
      return {
        id: rId,
        name: r ? r.name : 'Ruta Desconocida',
        avgDelay: data.count > 0 ? data.totalDelay / data.count : 0,
        count: data.count,
      };
    })
    .sort((a, b) => b.avgDelay - a.avgDelay)
    .slice(0, 5);

  // Causas principales de retraso
  const delayReasons: Record<string, number> = {};
  deliveries.forEach((d) => {
    if (d.delayReason && d.delayReason !== 'NINGUNA') {
      delayReasons[d.delayReason] = (delayReasons[d.delayReason] || 0) + 1;
    }
  });

  // --- 2. FLEET & OPERATORS CALCULATIONS ---
  // Operadores con más entregas (entregadas)
  const operatorDeliveriesCount = deliveries.reduce((acc, d) => {
    if (d.status === 'ENTREGADO' || d.status === 'COMPLETADO') {
      acc[d.operatorId] = (acc[d.operatorId] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const topOperators = Object.entries(operatorDeliveriesCount)
    .map(([opId, count]) => {
      const op = operators.find((o) => o.id === opId);
      return {
        id: opId,
        name: op ? op.name : 'Operador Desconocido',
        license: op ? op.licenseNumber : 'N/A',
        count,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Vehículos con más entregas (entregadas)
  const vehicleDeliveriesCount = deliveries.reduce((acc, d) => {
    if (d.status === 'ENTREGADO' || d.status === 'COMPLETADO') {
      acc[d.vehicleId] = (acc[d.vehicleId] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const topVehicles = Object.entries(vehicleDeliveriesCount)
    .map(([vId, count]) => {
      const veh = vehicles.find((v) => v.id === vId);
      return {
        id: vId,
        name: veh ? `${veh.brand} ${veh.model}` : 'Vehículo Desconocido',
        plate: veh ? veh.plate : 'N/A',
        count,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Vehículos con mayor consumo de combustible (eficiencia promedio menor)
  const vehicleFuelEfficiency = fuelRecords.reduce((acc, fr) => {
    if (!acc[fr.vehicleId]) acc[fr.vehicleId] = { totalEff: 0, count: 0 };
    acc[fr.vehicleId].totalEff += fr.fuelEfficiency || 5.0;
    acc[fr.vehicleId].count += 1;
    return acc;
  }, {} as Record<string, { totalEff: number; count: number }>);

  const mostConsumingVehicles = Object.entries(vehicleFuelEfficiency)
    .map(([vId, data]) => {
      const veh = vehicles.find((v) => v.id === vId);
      return {
        id: vId,
        name: veh ? `${veh.brand} ${veh.model}` : 'Vehículo Desconocido',
        plate: veh ? veh.plate : 'N/A',
        avgEfficiency: data.count > 0 ? data.totalEff / data.count : 5.0,
      };
    })
    .sort((a, b) => a.avgEfficiency - b.avgEfficiency) // menor km/L primero = mayor consumo
    .slice(0, 5);

  // Vehículos que requieren mantenimiento
  const vehiclesRequiringMaint = vehicles
    .filter((v) => {
      const hasOverdueMaint = maintenanceRecords.some(
        (m) => m.vehicleId === v.id && m.status === 'SCHEDULED' && new Date(m.nextMaintenanceDate) < new Date()
      );
      return v.status === 'MAINTENANCE' || hasOverdueMaint;
    })
    .map((v) => {
      const record = maintenanceRecords.find((m) => m.vehicleId === v.id && m.status === 'SCHEDULED');
      return {
        id: v.id,
        brand: v.brand,
        model: v.model,
        plate: v.plate,
        status: v.status,
        nextMaintenanceDate: record ? new Date(record.nextMaintenanceDate).toLocaleDateString() : 'Inmediato',
        reason: v.status === 'MAINTENANCE' ? 'En Taller por Correctivo' : 'Preventivo Vencido',
      };
    });

  // --- 3. DEMAND PATTERNS CALCULATIONS ---
  // Demanda por día de la semana
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const dayDemand = deliveries.reduce((acc, d) => {
    const dateObj = new Date(d.date);
    const dayName = dayNames[dateObj.getDay()];
    acc[dayName] = (acc[dayName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const demandByDay: DemandItem[] = dayNames.map((day) => ({
    name: day,
    count: dayDemand[day] || 0,
  }));

  const maxDayDemand = Math.max(...demandByDay.map((d) => d.count), 1);

  // Demanda por bloque de horario
  const scheduleDemand = deliveries.reduce((acc, d) => {
    if (d.scheduledTime) {
      const hour = parseInt(d.scheduledTime.split(':')[0]);
      if (hour >= 6 && hour < 12) {
        acc['Mañana (06:00 - 12:00)'] = (acc['Mañana (06:00 - 12:00)'] || 0) + 1;
      } else if (hour >= 12 && hour < 18) {
        acc['Tarde (12:00 - 18:00)'] = (acc['Tarde (12:00 - 18:00)'] || 0) + 1;
      } else {
        acc['Noche (18:00 - 06:00)'] = (acc['Noche (18:00 - 06:00)'] || 0) + 1;
      }
    }
    return acc;
  }, {} as Record<string, number>);

  const demandBySchedule: DemandItem[] = [
    { name: 'Mañana (06:00 - 12:00)', count: scheduleDemand['Mañana (06:00 - 12:00)'] || 0 },
    { name: 'Tarde (12:00 - 18:00)', count: scheduleDemand['Tarde (12:00 - 18:00)'] || 0 },
    { name: 'Noche (18:00 - 06:00)', count: scheduleDemand['Noche (18:00 - 06:00)'] || 0 },
  ];

  const maxScheduleDemand = Math.max(...demandBySchedule.map((s) => s.count), 1);

  // Peak Day and Peak Hour calculations
  const busiestDay = demandByDay.reduce((max, current) => (current.count > max.count ? current : max), {
    name: 'Ninguno',
    count: 0,
  });
  const busiestSchedule = demandBySchedule.reduce(
    (max, current) => (current.count > max.count ? current : max),
    { name: 'Ninguno', count: 0 }
  );

  return {
    loading,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    deliveries,
    totalDeliveries,
    totalCompleted,
    delayedCompleted,
    cancelledDeliveries,
    onTimeRate,
    averageDelay,
    totalFuelCost,
    totalMaintCost,
    totalOperativeCost,
    topRoutes,
    mostDelayedRoutes,
    delayReasons,
    topOperators,
    topVehicles,
    mostConsumingVehicles,
    vehiclesRequiringMaint,
    demandByDay,
    maxDayDemand,
    demandBySchedule,
    maxScheduleDemand,
    busiestDay,
    busiestSchedule,
    reload: loadAllData,
  };
};