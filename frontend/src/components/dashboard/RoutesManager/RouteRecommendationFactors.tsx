import React from 'react';
import type { RouteAlternative } from '../../../services/routing.service';

interface RouteRecommendationFactorsProps {
  alternative: RouteAlternative;
}

export const RouteRecommendationFactors: React.FC<RouteRecommendationFactorsProps> = ({
  alternative,
}) => {
  const { scoringFactors } = alternative;

  if (!scoringFactors) {
    return (
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 italic">
        No hay desglose de factores de puntuación disponible para esta alternativa.
      </div>
    );
  }

  // Determine utilized factors and those without data using operational terms
  const factorsUsed: string[] = ['Duración estimada', 'Distancia'];
  const factorsMissing: string[] = [];

  if (scoringFactors.historyAvailable) {
    factorsUsed.push('Puntualidad');
    factorsUsed.push('Retraso histórico');
    factorsUsed.push('Incidencias');
  } else {
    factorsMissing.push('Puntualidad');
    factorsMissing.push('Retraso histórico');
    factorsMissing.push('Incidencias');
  }

  if (scoringFactors.fuelEfficiencyAvailable) {
    factorsUsed.push('Consumo');
  } else {
    factorsMissing.push('Consumo');
  }

  const renderMetric = (label: string, value: any, suffix: string = '', fallback: string = 'Sin datos') => {
    return (
      <div className="flex justify-between items-center py-2 border-b border-slate-800 last:border-0 text-xs">
        <span className="text-slate-400">{label}</span>
        {value === undefined || value === null ? (
          <span className="text-slate-500 italic font-medium">{fallback}</span>
        ) : (
          <span className="font-semibold text-slate-200 font-mono">
            {value}{suffix}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Metrics Card */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 space-y-3">
        <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-400 font-mono">
          Métricas Operativas
        </h5>
        <div className="divide-y divide-slate-800">
          {renderMetric('Puntualidad', scoringFactors.historicalPunctuality, '%', 'Sin datos')}
          {renderMetric('Retraso histórico', scoringFactors.historicalDelayMin, ' min', 'Sin datos')}
          {renderMetric('Consumo', scoringFactors.expectedFuelLiters, ' L', 'Sin historial suficiente de combustible.')}
          {renderMetric('Incidencias', scoringFactors.historicalIncidents, ' por viaje', 'Sin datos')}
        </div>
        <div className="pt-2 flex justify-between items-center text-xs text-slate-500 border-t border-slate-800 font-mono">
          <span>Viajes históricos analizados:</span>
          <span className="text-slate-300 font-semibold">
            {scoringFactors.historicalTrips || 0}
          </span>
        </div>
      </div>

      {/* Scores and Categorized Factors Card */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 space-y-4">
        <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-400 font-mono">
          Análisis del Algoritmo
        </h5>
        
        <div className="space-y-2">
          <span className="text-slate-400 text-xs font-semibold block">Factores Utilizados:</span>
          <div className="flex flex-wrap gap-1.5">
            {factorsUsed.map((f, i) => (
              <span key={i} className="text-[10px] bg-indigo-950/40 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-medium">
                {f}
              </span>
            ))}
          </div>
        </div>

        {factorsMissing.length > 0 && (
          <div className="space-y-2">
            <span className="text-slate-400 text-xs font-semibold block">Factores sin Datos:</span>
            <div className="flex flex-wrap gap-1.5">
              {factorsMissing.map((f, i) => (
                <span key={i} className="text-[10px] bg-slate-800/40 text-slate-500 border border-slate-850 px-2 py-0.5 rounded font-medium italic">
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-slate-800 pt-3">
          <span className="text-slate-400 text-xs font-semibold block mb-2">Desglose de Puntuación (Score):</span>
          <div className="divide-y divide-slate-800">
            <div className="flex justify-between items-center py-1.5 text-xs">
              <span className="text-slate-500">Duración estimada</span>
              <span className="font-mono text-slate-300">{scoringFactors.durationScore}/100</span>
            </div>
            <div className="flex justify-between items-center py-1.5 text-xs">
              <span className="text-slate-500">Distancia</span>
              <span className="font-mono text-slate-300">{scoringFactors.distanceScore}/100</span>
            </div>
            {scoringFactors.historyAvailable && (
              <>
                <div className="flex justify-between items-center py-1.5 text-xs">
                  <span className="text-slate-500">Puntualidad</span>
                  <span className="font-mono text-slate-300">{scoringFactors.reliabilityScore}/100</span>
                </div>
                <div className="flex justify-between items-center py-1.5 text-xs">
                  <span className="text-slate-500">Retraso histórico</span>
                  <span className="font-mono text-slate-300">{scoringFactors.historicalDelayScore}/100</span>
                </div>
                <div className="flex justify-between items-center py-1.5 text-xs">
                  <span className="text-slate-500">Incidencias</span>
                  <span className="font-mono text-slate-300">{scoringFactors.operationalRiskScore}/100</span>
                </div>
              </>
            )}
            {scoringFactors.fuelEfficiencyAvailable && (
              <div className="flex justify-between items-center py-1.5 text-xs">
                <span className="text-slate-500">Consumo</span>
                <span className="font-mono text-slate-300">{scoringFactors.fuelEfficiencyScore}/100</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteRecommendationFactors;
