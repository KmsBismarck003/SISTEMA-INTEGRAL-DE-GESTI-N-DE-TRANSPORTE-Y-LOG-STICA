export const ChartColors = {
  // Align with design token palette
  background:  '#111113',
  surface:     'rgba(24, 24, 27, 0.6)',
  border:      'rgba(255, 255, 255, 0.08)',
  gridLine:    'rgba(255, 255, 255, 0.04)',
  textMuted:   '#71717a',
  textPrimary: '#f4f4f5',

  // Data palette — refined, no neon
  clusters: [
    '#3b82f6', // Blue
    '#22c55e', // Green
    '#f59e0b', // Amber
    '#ef4444', // Red
    '#a78bfa', // Violet
    '#38bdf8', // Sky
  ],
  centroid: '#ef4444',
  accent:   '#3b82f6',
  warning:  '#f59e0b',
  danger:   '#ef4444',
  success:  '#22c55e',
};

export const getClusterColor = (desc: string): string => {
  const d = desc.toLowerCase();
  // Severe / critical issues / High wear / High consumption
  if (
    d.includes('crítico') ||
    d.includes('crónico') ||
    d.includes('alto') ||
    d.includes('desgaste alto') ||
    d.includes('retraso alto') ||
    d.includes('alto consumo') ||
    d.includes('pesado')
  ) {
    return '#f43f5e'; // Rose/Red
  }
  // Warning / Moderated issues / Average / Medium
  if (
    d.includes('retraso') ||
    d.includes('moderado') ||
    d.includes('promedio') ||
    d.includes('consumo promedio') ||
    d.includes('desgaste moderado') ||
    d.includes('mediano')
  ) {
    return '#f59e0b'; // Amber/Warning
  }
  // Punctual / Low / Efficiency / Good / Normal
  if (
    d.includes('puntual') ||
    d.includes('bajo') ||
    d.includes('saludable') ||
    d.includes('eficiente') ||
    d.includes('desgaste bajo') ||
    d.includes('nuevo') ||
    d.includes('estándar') ||
    d.includes('ligero')
  ) {
    return '#10b981'; // Emerald/Green
  }
  // Standard features
  if (d.includes('larga') || d.includes('frecuencia')) {
    return '#a78bfa'; // Violet/Purple
  }
  return '#3b82f6'; // Default Blue
};

// --- Escalas de severidad continuas (gradiente, no bandas planas) ---
// Interpola entre dos colores hex (t en 0..1).
const lerpHex = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
};

// Rampa azul -> ámbar -> rojo (t=0 menor severidad, t=1 mayor).
const rampBlueRed = (t: number): string =>
  t < 0.5 ? lerpHex('#6366f1', '#f59e0b', t * 2) : lerpHex('#f59e0b', '#ef4444', (t - 0.5) * 2);

// Color relativo al conjunto mostrado: el valor mínimo del set queda en azul y
// el máximo en rojo. Pensado para rankings Top-N, donde los valores se amontonan
// cerca del máximo y un umbral fijo (p. ej. 66% del máximo) pintaría todo rojo.
export const severityColor = (v: number, min: number, max: number): string => {
  if (!(max > min)) return '#6366f1';
  const t = Math.min(1, Math.max(0, (v - min) / (max - min)));
  return rampBlueRed(t);
};

/**
 * ChartCardClass — base visual for all chart containers in the analytics module.
 * Uses CSS variables from the design system so it adapts to light/dark themes.
 */
export const ChartCardClass = `
  bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl
  p-6 sm:p-8 shadow-sm report-card
`;

export const formatOdometer = (value: number) => {
  return `${(value / 1000).toFixed(0)}k km`;
};

export const formatCapacity = (value: number) => {
  return `${(value / 1000).toFixed(1)}t`;
};

/**
 * Shared chart header component pattern for consistent chart titles.
 */
export const chartHeaderStyles = {
  wrapper: 'flex items-start gap-3 mb-5',
  icon: 'h-5 w-5 shrink-0 mt-0.5',
  title: 'text-sm font-semibold text-[var(--text-primary)] leading-snug',
  description: 'text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed',
};

/**
 * Standard chart container height classes for responsive behavior.
 */
export const chartHeights = {
  /** Default chart area height */
  default: 'h-80 sm:h-96',
  /** Compact chart area (pie charts, small visualizations) */
  compact: 'h-64 sm:h-72',
  /** Tall chart area (complex visualizations with many data points) */
  tall: 'h-96 sm:h-[28rem]',
};

/**
 * Empty state container pattern for consistent empty data displays.
 */
export const emptyStateStyles = `
  h-64 sm:h-72 flex flex-col items-center justify-center
  text-[var(--text-muted)] text-xs gap-3
`;

export default {
  ChartColors,
  ChartCardClass,
  chartHeaderStyles,
  chartHeights,
  emptyStateStyles,
  formatOdometer,
  formatCapacity,
};
