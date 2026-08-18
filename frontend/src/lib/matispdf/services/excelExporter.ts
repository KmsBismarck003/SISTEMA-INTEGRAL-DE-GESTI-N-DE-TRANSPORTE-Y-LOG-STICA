import * as XLSX from "xlsx";

const SHEET_MAP: [string, string][] = [
  ["trips_by_month", "Viajes por Mes"],
  ["trips_by_plant", "Viajes por Planta"],
  ["trips_by_day_of_week", "Viajes por Dia"],
  ["trips_by_hour", "Viajes por Hora"],
  ["fuel_spent_by_month", "Gasto Combustible Mes"],
  ["consumption_by_vehicle", "Consumo por Vehiculo"],
  ["fuel_cost_by_vehicle", "Costo Combustible Veh"],
  ["fuel_efficiency", "Eficiencia Combustible"],
  ["abnormal_consumption", "Consumo Anormal"],
  ["failures_by_vehicle", "Fallas por Vehiculo"],
  ["failure_causes", "Causas de Fallas"],
  ["maintenance_by_vehicle", "Mantenimiento por Veh"],
  ["maint_cost_by_vehicle", "Costo Taller por Veh"],
  ["operative_cost_by_vehicle", "Costo Operativo por Veh"],
  ["incidents_frequent", "Incidencias Frecuentes"],
  ["incidents_by_month", "Incidencias por Mes"],
  ["incidents_by_vehicle", "Incidencias por Veh"],
  ["incidents_by_route", "Incidencias por Ruta"],
  ["operators_trips", "Viajes por Operador"],
  ["operators_deliveries", "Entregas por Operador"],
  ["routes_trips", "Viajes por Ruta"],
  ["routes_delays", "Demoras por Ruta"],
  ["routes_duration", "Duracion por Ruta"],
  ["deliveries_by_month", "Entregas por Mes"],
  ["completed_vs_incidents", "Completados vs Incid"],
  ["delayed_deliveries", "Entregas con Retraso"],
  ["service_type_demand", "Demanda por Servicio"],
  ["delay_causes_ranking", "Ranking Causas Demora"],
  ["fuel_cost_by_route", "Costo Combustible Ruta"],
];

const toRows = (value: any): any[][] => {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    if (typeof value[0] === "object" && value[0] !== null) {
      return value.map((item) => Object.keys(item).map((k) => item[k]));
    }
    return value.map((v) => [v]);
  }
  if (value && typeof value === "object") {
    return [Object.keys(value).map((k) => value[k])];
  }
  return [];
};

export const exportOperationalReportToExcel = (
  data: Record<string, any>,
  filename: string,
  includeKeys?: string[]
) => {
  const wb = XLSX.utils.book_new();
  let appended = 0;

  const target = SHEET_MAP.filter(([key]) => !includeKeys || includeKeys.includes(key));

  for (const [key, sheetName] of target) {
    const rows = data[key];
    if (rows === undefined || rows === null) continue;
    const rowMatrix = toRows(rows);
    if (rowMatrix.length === 0) continue;

    let headers: string[] = [];
    if (Array.isArray(rows) && rows.length > 0 && typeof rows[0] === "object" && rows[0] !== null) {
      headers = Object.keys(rows[0]);
    } else if (rows && typeof rows === "object" && !Array.isArray(rows)) {
      headers = Object.keys(rows);
    }

    const ws = XLSX.utils.aoa_to_sheet(headers.length > 0 ? [headers, ...rowMatrix] : rowMatrix);
    const finalName = sheetName.slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, finalName);
    appended++;
  }

  if (appended === 0) {
    const ws = XLSX.utils.aoa_to_sheet([["No hay datos para exportar"]]);
    XLSX.utils.book_append_sheet(wb, ws, "Sin datos");
  }

  XLSX.writeFile(wb, filename);
};

export const exportDataToExcel = (
  sheets: { name: string; rows: any[][] }[],
  filename: string
) => {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows.length > 0 ? sheet.rows : [["Sin datos"]]);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
};