import type { FuelRecord, MaintenanceRecord, Delivery } from '../types';

export interface DateRange {
  startDate: string;
  endDate: string;
}

export const withinRange = (dateStr: string, { startDate, endDate }: DateRange): boolean => {
  const day = dateStr ? dateStr.substring(0, 10) : '';
  if (startDate && day < startDate) return false;
  if (endDate && day > endDate) return false;
  return true;
};

export const filterFuelByRange = (records: FuelRecord[], range: DateRange): FuelRecord[] =>
  records.filter((r) => withinRange(r.date, range));

export const filterMaintenanceByRange = (records: MaintenanceRecord[], range: DateRange): MaintenanceRecord[] =>
  records.filter((r) => withinRange(r.date, range));

export const filterDeliveriesByRange = (deliveries: Delivery[], range: DateRange): Delivery[] =>
  deliveries.filter((d) => withinRange(d.date, range));

export const countByKey = <T extends { id: string }>(items: T[], key: keyof T): Record<string, number> =>
  items.reduce((acc, item) => {
    const value = String(item[key]);
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);