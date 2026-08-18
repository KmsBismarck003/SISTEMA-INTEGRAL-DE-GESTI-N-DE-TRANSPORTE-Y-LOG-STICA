import React, { useCallback, useState } from "react";
import { FileDown, FileSpreadsheet, Loader2 } from "lucide-react";

export interface ExportButtonProps {
  onClick: () => Promise<void> | void;
  label?: string;
  variant?: "pdf" | "excel";
  icon?: React.ReactNode;
  title?: string;
  disabled?: boolean;
}

const VARIANT_STYLE: Record<string, React.CSSProperties> = {
  pdf: {
    backgroundColor: "#0f172a",
    color: "#ffffff",
  },
  excel: {
    backgroundColor: "#14532d",
    color: "#ffffff",
  },
};

export const ExportButton: React.FC<ExportButtonProps> = ({
  onClick,
  label,
  variant = "pdf",
  icon,
  title,
  disabled,
}) => {
  const [busy, setBusy] = useState(false);

  const handleClick = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onClick();
    } catch (error) {
      console.error("Error al exportar el reporte:", error);
      alert("Hubo un error al generar el archivo. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }, [busy, onClick]);

  const defaultIcon =
    variant === "excel" ? (
      <FileSpreadsheet size={15} strokeWidth={2} />
    ) : (
      <FileDown size={15} strokeWidth={2} />
    );

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy || disabled}
      title={title}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        padding: "0.4rem 0.75rem",
        border: "none",
        borderRadius: "6px",
        fontWeight: 600,
        fontSize: "0.72rem",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        cursor: busy || disabled ? "not-allowed" : "pointer",
        opacity: busy || disabled ? 0.65 : 1,
        transition: "opacity 0.15s ease",
        ...VARIANT_STYLE[variant],
      }}
    >
      {busy ? <Loader2 size={15} className="animate-spin" /> : icon ?? defaultIcon}
      <span>{busy ? "Generando..." : label ?? (variant === "excel" ? "Exportar Excel" : "Exportar PDF")}</span>
    </button>
  );
};

export default ExportButton;