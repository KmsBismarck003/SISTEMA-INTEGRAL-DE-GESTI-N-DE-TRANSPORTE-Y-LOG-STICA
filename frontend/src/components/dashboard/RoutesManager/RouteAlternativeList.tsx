import React from 'react';
import type { RouteAlternative } from '../../../services/routing.service';

interface RouteAlternativeListProps {
  alternatives: RouteAlternative[];
  selectedAlternativeIndex: number | null;
  onSelectAlternative: (index: number) => void;
}

export const RouteAlternativeList: React.FC<RouteAlternativeListProps> = ({
  alternatives,
  selectedAlternativeIndex,
  onSelectAlternative,
}) => {
  return (
    <div className="space-y-3">
      {alternatives.map((alt, index) => {
        const isRecommended = index === 0;
        const isSelected = selectedAlternativeIndex === index;

        return (
          <div
            key={index}
            onClick={() => onSelectAlternative(index)}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              isSelected
                ? 'bg-indigo-950/40 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.15)]'
                : 'bg-slate-900/60 border-slate-800 hover:border-indigo-500/50'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span
                className={`text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-full border ${
                  isRecommended
                    ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/20'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {isRecommended ? 'Ruta recomendada' : `Alternativa #${index + 1}`}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Puntuación: {alt.totalScore}/100
              </span>
            </div>
            <h5 className="text-sm font-bold text-slate-100">{alt.name}</h5>
            <div className="grid grid-cols-2 gap-4 mt-2 text-xs text-slate-300">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">
                  Distancia
                </span>
                {alt.distanceKm} km
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-mono">
                  Duración estimada
                </span>
                {alt.estimatedDurationMin} min
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default RouteAlternativeList;
