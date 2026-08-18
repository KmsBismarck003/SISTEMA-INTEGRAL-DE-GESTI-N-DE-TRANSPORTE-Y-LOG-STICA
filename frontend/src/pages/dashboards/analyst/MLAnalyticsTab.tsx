import React, { useState, useRef } from 'react';
import { VehicleKMeansChart, RouteKMeansChart, VehiclePCAChart, RouteDelayPredictor, VehicleFuelDiagnostics, MaintenanceCostPredictor } from '../../../components/charts';
import { Card, CardContent } from '../../../components/ui/Card';
import { generatePDFReport, collectReportSections, ExportButton, ReportExportModal } from '../../../lib/matispdf';
import type { ReportSection } from '../../../lib/matispdf';
import { getStoredUser } from '../../../services/auth.service';
import { Brain, LayoutGrid, MapPinned, Award, Fuel, Wrench } from 'lucide-react';

type MLSubTab = 'delay' | 'kmeans' | 'routes_kmeans' | 'pca' | 'fuel_diagnostic' | 'maint_predict';

interface TabDef {
  id: MLSubTab;
  icon: React.ReactNode;
  label: string;         // Short label for tab button
  heading: string;       // Plain-language heading
  what: string;          // What this tells you
  how: string;           // What to do with it
  accentBg: string;
  accentText: string;
}

const TABS: TabDef[] = [
  {
    id: 'delay',
    icon: <Brain className="h-4 w-4" />,
    label: 'Predicción de Demoras',
    heading: '¿El pedido llegará a tiempo?',
    what: 'Te dice si una ruta tiene riesgo de retrasarse según el horario de salida y el historial real de entregas.',
    how: 'Selecciona la ruta y hora de salida. El sistema te dirá si hay riesgo y qué hacer al respecto.',
    accentBg: 'bg-[var(--accent-subtle)]',
    accentText: 'text-[var(--accent)]',
  },
  {
    id: 'kmeans',
    icon: <LayoutGrid className="h-4 w-4" />,
    label: 'Grupos de Vehículos',
    heading: 'Vehículos clasificados por comportamiento',
    what: 'El sistema agrupó automáticamente los vehículos según su kilometraje y consumo. Cada grupo se comporta de manera similar.',
    how: 'Identifica si algún vehículo está en el grupo "problemático" (alto consumo, muchos km). Esos necesitan atención prioritaria.',
    accentBg: 'bg-[var(--success-subtle)]',
    accentText: 'text-[var(--success)]',
  },
  {
    id: 'routes_kmeans',
    icon: <MapPinned className="h-4 w-4" />,
    label: 'Grupos de Rutas',
    heading: 'Rutas clasificadas por patrón de operación',
    what: 'Las rutas se agruparon automáticamente por distancia, retrasos y frecuencia. Cada grupo tiene un perfil operativo distinto.',
    how: 'Las rutas con retrasos frecuentes están marcadas. Úsalo para priorizar dónde enfocar mejoras operativas.',
    accentBg: 'bg-[var(--info-subtle)]',
    accentText: 'text-[var(--info)]',
  },
  {
    id: 'pca',
    icon: <Award className="h-4 w-4" />,
    label: 'Factores Clave de Flota',
    heading: '¿Qué factores afectan más el rendimiento?',
    what: 'El análisis identificó qué variables (km, edad, consumo, fallas) tienen mayor influencia en el desempeño general de la flota.',
    how: 'Concentra los recursos en los factores con mayor peso. Si el kilometraje domina, enfoca el presupuesto en preventivos por km.',
    accentBg: 'bg-[var(--warning-subtle)]',
    accentText: 'text-[var(--warning)]',
  },
  {
    id: 'fuel_diagnostic',
    icon: <Fuel className="h-4 w-4" />,
    label: 'Diagnóstico Combustible',
    heading: '¿Qué vehículos gastan más de lo normal?',
    what: 'Detecta automáticamente qué unidades consumen más combustible del esperado para su tipo, comparando contra el estándar de la flota.',
    how: 'Los vehículos marcados en rojo consumen anormalmente. Programa revisión mecánica urgente para esas unidades.',
    accentBg: 'bg-[var(--warning-subtle)]',
    accentText: 'text-[var(--warning)]',
  },
  {
    id: 'maint_predict',
    icon: <Wrench className="h-4 w-4" />,
    label: 'Predicción Taller',
    heading: '¿Cuánto costará el próximo mantenimiento?',
    what: 'Estima el costo de mantenimiento de cualquier vehículo según su kilometraje y antigüedad, aprendiendo del historial real de talleres.',
    how: 'Ingresa los datos del vehículo. Si el costo proyectado es alto, evalúa si conviene renovar la unidad en lugar de seguir reparándola.',
    accentBg: 'bg-[var(--danger-subtle)]',
    accentText: 'text-[var(--danger)]',
  },
];

const SUB_TAB_LABELS: Record<MLSubTab, string> = {
  delay: 'Predicción de Demoras',
  kmeans: 'Grupos de Vehículos',
  routes_kmeans: 'Grupos de Rutas',
  pca: 'Factores Clave de la Flota',
  fuel_diagnostic: 'Diagnóstico de Combustible',
  maint_predict: 'Predicción de Costos de Taller',
};

export const MLAnalyticsTab: React.FC = () => {
  const [subTab, setSubTab] = useState<MLSubTab>('delay');
  const contentRef = useRef<HTMLDivElement>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportSections, setExportSections] = useState<ReportSection[]>([]);
  const user = getStoredUser();

  const activeTab = TABS.find(t => t.id === subTab)!;

  const handleExportPDF = () => {
    setExportSections(collectReportSections(contentRef.current));
    setExportModalOpen(true);
  };

  const handleGeneratePDF = async (selected: ReportSection[]) => {
    await generatePDFReport({
      title: `Reporte de Análisis — ${SUB_TAB_LABELS[subTab]}`,
      subtitle: 'Análisis automático elaborado con los datos del sistema.',
      filename: `reporte_ml_${subTab}.pdf`,
      sections: selected,
    });
    setExportModalOpen(false);
  };

  const renderContent = () => {
    switch (subTab) {
      case 'delay':          return <RouteDelayPredictor />;
      case 'kmeans':         return <VehicleKMeansChart />;
      case 'routes_kmeans':  return <RouteKMeansChart />;
      case 'pca':            return <VehiclePCAChart />;
      case 'fuel_diagnostic': return <VehicleFuelDiagnostics />;
      case 'maint_predict':  return <MaintenanceCostPredictor />;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Tab navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex gap-1 border-b border-[var(--border-subtle)] pb-2 overflow-x-auto flex-1 min-w-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap transition-all duration-150
                ${subTab === t.id
                  ? 'bg-[var(--bg-elevated)] border border-b-0 border-[var(--border-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }
              `}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
        <div className="shrink-0">
          <ExportButton variant="pdf" label="Exportar PDF" onClick={handleExportPDF} />
        </div>
      </div>

      {/* Active section context banner */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${activeTab.accentBg} shrink-0`}>
              <span className={activeTab.accentText}>{activeTab.icon}</span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2">{activeTab.heading}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mt-0.5 shrink-0">Qué muestra:</span>
                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">{activeTab.what}</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] mt-0.5 shrink-0">Cómo usarlo:</span>
                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">{activeTab.how}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chart content */}
      <div ref={contentRef}>
        <Card>
          <CardContent className="p-6 sm:p-8">
            {renderContent()}
          </CardContent>
        </Card>
      </div>

      <ReportExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={`Reporte de Analítica ML — ${SUB_TAB_LABELS[subTab]}`}
        subtitle="Modelos de Inteligencia Artificial sobre datos operativos del sistema."
        sections={exportSections}
        author={user ? { name: user.fullName || user.username, role: user.role } : null}
        onConfirm={handleGeneratePDF}
      />
    </div>
  );
};

export default MLAnalyticsTab;
