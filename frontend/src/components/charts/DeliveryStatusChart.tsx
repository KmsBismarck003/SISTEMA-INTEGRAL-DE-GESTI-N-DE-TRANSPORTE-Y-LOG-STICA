import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartColors } from './ChartStyles';
import { CheckCircle2, AlertTriangle, PlayCircle, Hourglass, Undo2, XCircle } from 'lucide-react';

interface Delivery {
  id: string;
  status: string;
  delayMin: number;
}

interface DeliveryStatusChartProps {
  deliveries: Delivery[];
}

export const DeliveryStatusChart: React.FC<DeliveryStatusChartProps> = ({ deliveries }) => {
  const total = deliveries.length;

  const isCompleted = (status: string) => status === 'ENTREGADO' || status === 'COMPLETADO';

  const onTime = deliveries.filter((d) => isCompleted(d.status) && d.delayMin <= 0).length;
  const delayed = deliveries.filter((d) => isCompleted(d.status) && d.delayMin > 0).length;
  const inTransit = deliveries.filter((d) => d.status === 'EN_RUTA').length;
  const pending = deliveries.filter((d) => d.status === 'PENDING').length;
  const returning = deliveries.filter((d) => d.status === 'RETORNANDO').length;
  const cancelled = deliveries.filter((d) => d.status === 'CANCELADO' || d.status === 'REBOTADO').length;

  const chartData = [
    { name: 'Exitosas (A Tiempo)', value: onTime, color: ChartColors.success },
    { name: 'Con Retraso', value: delayed, color: ChartColors.warning },
    { name: 'En Ruta', value: inTransit, color: '#6366f1' },
    { name: 'Pendientes', value: pending, color: '#94a3b8' },
    { name: 'Retornando', value: returning, color: '#f59e0b' },
    { name: 'Canceladas / Rebotadas', value: cancelled, color: ChartColors.danger },
  ].filter(item => item.value > 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const pct = total > 0 ? ((data.value / total) * 100).toFixed(1) : 0;
      return (
        <div className="bg-slate-950/95 border border-slate-800 px-3 py-2 rounded-xl text-xxs shadow-xl backdrop-blur-sm">
          <p className="font-bold text-slate-100">{data.name}</p>
          <p className="text-slate-350 mt-0.5">
            Cantidad: <span className="font-bold text-slate-200">{data.value}</span> ({pct}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col items-center justify-between h-full min-h-[260px] gap-4">
      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-xxs py-12">
          No hay despachos registrados para mostrar.
        </div>
      ) : (
        <>
          <div className="h-44 w-full relative flex items-center justify-center">
            <div className="absolute text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Total</span>
              <span className="text-2xl font-black text-slate-100">{total}</span>
              <span className="text-[9px] text-slate-400 block font-semibold">Viajes</span>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(9, 13, 22, 0.6)" strokeWidth={1} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full text-xxs px-2">
            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">A Tiempo</span>
                <span className="font-extrabold text-slate-200 text-xs">{onTime}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">Demoradas</span>
                <span className="font-extrabold text-slate-200 text-xs">{delayed}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <PlayCircle className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">En Ruta</span>
                <span className="font-extrabold text-slate-200 text-xs">{inTransit}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <Hourglass className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">Pendientes</span>
                <span className="font-extrabold text-slate-200 text-xs">{pending}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <Undo2 className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">Retornando</span>
                <span className="font-extrabold text-slate-200 text-xs">{returning}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-1.5 rounded-lg bg-slate-950/20 border border-slate-900/30">
              <XCircle className="h-4 w-4 text-rose-450 shrink-0 mt-0.5" />
              <div>
                <span className="block text-slate-400 font-medium">Canceladas / Rebotadas</span>
                <span className="font-extrabold text-slate-200 text-xs">{cancelled}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DeliveryStatusChart;