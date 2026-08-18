import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";
import { BarChart3, CheckSquare, FileDown, Square, UserRound } from "lucide-react";
import type { ReportSection } from "../services/pdfGenerator";

interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  summary?: { label: string; value: string }[];
  sections: ReportSection[];
  author?: { name: string; role?: string } | null;
  onConfirm: (selected: ReportSection[]) => Promise<void> | void;
}

const formatGeneratedAt = () =>
  new Date().toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const ReportExportModal: React.FC<ReportExportModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  summary,
  sections,
  author,
  onConfirm,
}) => {
  const validSections = useMemo(() => sections.filter((s) => s.element), [sections]);
  const [selected, setSelected] = useState<number[]>([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelected(validSections.map((_, i) => i));
      setExporting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const allSelected = validSections.length > 0 && selected.length === validSections.length;

  const toggleAll = () => {
    setSelected(allSelected ? [] : validSections.map((_, i) => i));
  };

  const toggleIndex = (i: number) => {
    setSelected((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  };

  const handleConfirm = async () => {
    const chosen = validSections.filter((_, i) => selected.includes(i));
    if (chosen.length === 0 || exporting) return;
    setExporting(true);
    try {
      await onConfirm(chosen);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Exportar Reporte PDF"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={exporting}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleConfirm} isLoading={exporting} disabled={selected.length === 0}>
            <FileDown size={14} strokeWidth={2} />
            Generar PDF ({selected.length})
          </Button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Información del reporte */}
        <div
          style={{
            padding: "12px 14px",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-overlay)",
          }}
        >
          <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: "var(--text-primary)" }}>
            {title}
          </p>
          {subtitle && (
            <p style={{ margin: "4px 0 0", fontSize: 11, color: "var(--text-muted)" }}>
              {subtitle}
            </p>
          )}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "6px 14px",
              marginTop: 8,
              paddingTop: 8,
              borderTop: "1px solid var(--border-subtle)",
              fontSize: 11,
              color: "var(--text-muted)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <UserRound size={12} strokeWidth={2} />
              {author?.name ? `Elaborado por: ${author.name}${author.role ? ` (${author.role})` : ""}` : "Autor: —"}
            </span>
            <span>Generado: {formatGeneratedAt()}</span>
          </div>
        </div>

        {/* Selector de diagramas */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "var(--text-primary)" }}>
              Diagramas disponibles ({validSections.length})
            </p>
            <button
              type="button"
              onClick={toggleAll}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 600,
                color: "var(--accent)",
                padding: 0,
              }}
            >
              {allSelected ? (
                <>
                  <Square size={13} strokeWidth={2} />
                  Quitar todos
                </>
              ) : (
                <>
                  <CheckSquare size={13} strokeWidth={2} />
                  Seleccionar todos
                </>
              )}
            </button>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              maxHeight: 300,
              overflowY: "auto",
              paddingRight: 4,
            }}
          >
            {validSections.length === 0 && (
              <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>
                No hay diagramas disponibles para exportar.
              </p>
            )}
            {validSections.map((s, i) => {
              const checked = selected.includes(i);
              const label = s.title || `Diagrama ${i + 1}`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleIndex(i)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    width: "100%",
                    textAlign: "left",
                    padding: "9px 11px",
                    borderRadius: "var(--radius-md)",
                    border: `1px solid ${checked ? "var(--accent)" : "var(--border-base)"}`,
                    background: checked ? "var(--accent-soft, rgba(99,102,241,0.08))" : "var(--bg-surface)",
                    cursor: "pointer",
                    transition: "all 0.12s ease",
                    fontSize: 12,
                    color: "var(--text-primary)",
                    fontWeight: checked ? 600 : 500,
                  }}
                >
                  {checked ? (
                    <CheckSquare size={15} strokeWidth={2} style={{ color: "var(--accent)", flexShrink: 0 }} />
                  ) : (
                    <Square size={15} strokeWidth={2} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                  )}
                  <BarChart3 size={14} strokeWidth={2} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 11, color: "var(--text-muted)", lineHeight: 1.5 }}>
          {summary && summary.length > 0
            ? "El reporte incluirá siempre la tabla de indicadores principales. Selecciona los diagramas que deseas adjuntar."
            : "Selecciona los diagramas que deseas adjuntar al reporte."}
        </p>
      </div>
    </Modal>
  );
};

export default ReportExportModal;
