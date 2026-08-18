import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { toCanvas } from "html-to-image";
import { getStoredUser } from "../../../services/auth.service";

export interface ReportSectionColumn {
  key: string;
  label: string;
  format?: (value: any, row: any) => string;
}

export interface ReportSection {
  element: HTMLElement | null;
  title?: string;
  data?: any[];
  columns?: ReportSectionColumn[];
}

export interface PdfReportConfig {
  title?: string;
  subtitle?: string;
  filename?: string;
  author?: string;
  authorRole?: string;
  summary?: { label: string; value: string }[];
  sections?: ReportSection[];
  accentColor?: [number, number, number];
}

interface JsPDFWithTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

const MARGIN = 15;
const FOOTER_GAP = 15;

const formatGeneratedAt = () =>
  new Date().toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const addPageHeader = (
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  title: string,
  subtitle: string,
  accentColor: [number, number, number],
  author?: { name: string; role?: string }
) => {
  const y = MARGIN;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...accentColor);
  doc.text("SISTEMA MATIS", MARGIN, y + 5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 115);
  const dateText = `Generado: ${formatGeneratedAt()}`;
  doc.text(dateText, pageWidth - MARGIN - doc.getTextWidth(dateText), y + 5);

  doc.setDrawColor(215, 215, 220);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y + 9, pageWidth - MARGIN, y + 9);

  let currentY = y + 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(25, 25, 30);
  const titleLines = doc.splitTextToSize(title, pageWidth - MARGIN * 2);
  doc.text(titleLines, MARGIN, currentY);
  currentY += titleLines.length * 6.5;

  if (subtitle) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10.5);
    doc.setTextColor(90, 90, 95);
    const subLines = doc.splitTextToSize(subtitle, pageWidth - MARGIN * 2);
    doc.text(subLines, MARGIN, currentY);
    currentY += subLines.length * 4.5 + 4;
  } else {
    currentY += 4;
  }

  // Quién elaboró el reporte (autor) + fecha, para trazabilidad.
  if (author?.name) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 115);
    const authorText = `Elaborado por: ${author.name}${author.role ? ` (${author.role})` : ""}`;
    doc.text(authorText, MARGIN, currentY);
    currentY += 5;
  }

  doc.setDrawColor(225, 225, 230);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, currentY, pageWidth - MARGIN, currentY);

  return { currentY: currentY + 7, maxContentBottom: pageHeight - MARGIN - FOOTER_GAP };
};

const addPageFooter = (doc: jsPDF, pageWidth: number, pageHeight: number) => {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(145, 145, 150);
    doc.text("Documento generado automáticamente por MATIS.", MARGIN, pageHeight - 9);
    const pageText = `Página ${i} de ${totalPages}`;
    doc.text(pageText, pageWidth - MARGIN - doc.getTextWidth(pageText), pageHeight - 9);
  }
};

const captureElement = async (element: HTMLElement): Promise<HTMLCanvasElement> => {
  const computedBg = getComputedStyle(element).backgroundColor;
  const bg =
    computedBg && computedBg !== "transparent" && computedBg !== "rgba(0, 0, 0, 0)"
      ? computedBg
      : "#18181b";
  return toCanvas(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: bg,
  });
};

/**
 * Dibuja un diagrama completo en el PDF.
 * - Si no cabe en el espacio restante de la página actual, salta de hoja
 *   para que el diagrama nunca quede cortado a la mitad.
 * - Si el diagrama es más alto que una página completa de contenido,
 *   se escala proporcionalmente para que quepa íntegro.
 */
const addImageFitted = (
  doc: jsPDF,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  targetWidth: number,
  maxContentBottom: number
): number => {
  const pxW = canvas.width;
  const pxH = canvas.height;
  const maxContentHeight = maxContentBottom - MARGIN;

  let imgW = targetWidth;
  let imgH = (pxH * imgW) / pxW;

  if (imgH > maxContentHeight) {
    imgW = (maxContentHeight * imgW) / imgH;
    imgH = maxContentHeight;
  }

  if (y + imgH > maxContentBottom) {
    doc.addPage();
    y = MARGIN;
  }

  doc.addImage(canvas.toDataURL("image/png"), "PNG", x, y, imgW, imgH);
  doc.setDrawColor(205, 205, 210);
  doc.setLineWidth(0.3);
  doc.rect(x, y, imgW, imgH);

  return y + imgH;
};

/**
 * Renders a full data table below the chart in the PDF.
 * Each section.data row becomes a table row; section.columns defines
 * which keys to show and how to format them.
 */
const renderDetailTable = (
  doc: JsPDFWithTable,
  section: ReportSection,
  startY: number,
  contentWidth: number,
  maxContentBottom: number,
  pageWidth: number
): number => {
  const { data = [], columns = [] } = section;
  if (data.length === 0 || columns.length === 0) return startY;

  // Table header
  const head = [columns.map((c) => c.label)];

  // Table body — format each cell
  const body = data.map((row) =>
    columns.map((col) => {
      const raw = row[col.key];
      if (col.format) return String(col.format(raw, row));
      if (raw === null || raw === undefined) return "—";
      if (typeof raw === "number") {
        // Auto-format currency-like values
        if (col.key.includes("cost") || col.key.includes("Cost")) {
          return `$${raw.toLocaleString("es-MX", { maximumFractionDigits: 2 })}`;
        }
        if (col.key.includes("efficiency") || col.key.includes("Efficiency") || col.key.includes("km/L")) {
          return `${raw} km/L`;
        }
        if (col.key.includes("deviation") || col.key.includes("Deviation") || col.key.includes("%")) {
          return `${raw}%`;
        }
        if (Number.isInteger(raw)) return raw.toLocaleString("es-MX");
        return raw.toLocaleString("es-MX", { maximumFractionDigits: 2 });
      }
      return String(raw);
    })
  );

  // Section subtitle
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 65);
  doc.text(`Datos detallados (${data.length} registros)`, MARGIN, startY);
  startY += 5;

  // If the table is very tall, it will automatically flow to new pages.
  autoTable(doc, {
    startY,
    head,
    body,
    theme: "striped",
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [40, 40, 45],
      lineColor: [215, 215, 220],
      lineWidth: 0.15,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [55, 60, 70],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "left",
      fontSize: 8.5,
    },
    alternateRowStyles: { fillColor: [248, 248, 250] },
    margin: { left: MARGIN, right: MARGIN, bottom: FOOTER_GAP },
    tableWidth: contentWidth,
    didDrawPage: (data) => {
      // Re-add header/footer on each new page autoTable creates.
      addPageFooter(doc, pageWidth, doc.internal.pageSize.getHeight());
    },
  });

  return (doc.lastAutoTable?.finalY ?? startY) + 5;
};

export const generatePDFReport = async ({
  title = "Reporte Analítico",
  subtitle = "",
  filename = "reporte_matis.pdf",
  author,
  authorRole,
  summary = [],
  sections = [],
  accentColor = [33, 37, 41],
}: PdfReportConfig) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" }) as JsPDFWithTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;

  // Por defecto, el autor se obtiene del usuario autenticado.
  const storedUser = getStoredUser();
  const resolvedAuthor = author
    ? { name: author, role: authorRole }
    : storedUser
      ? { name: storedUser.fullName || storedUser.username, role: storedUser.role }
      : undefined;

  const header = addPageHeader(
    doc,
    pageWidth,
    pageHeight,
    title,
    subtitle,
    accentColor,
    resolvedAuthor
  );
  let currentY = header.currentY;
  const maxContentBottom = header.maxContentBottom;

  if (summary.length > 0) {
    autoTable(doc, {
      startY: currentY,
      head: [["Indicador", "Valor"]],
      body: summary.map((row) => [row.label, row.value]),
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 9.5,
        cellPadding: 3.5,
        textColor: [40, 40, 45],
        lineColor: [215, 215, 220],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [240, 240, 244],
        textColor: [20, 20, 25],
        fontStyle: "bold",
        halign: "left",
      },
      alternateRowStyles: { fillColor: [250, 250, 252] },
      columnStyles: {
        0: { fontStyle: "bold" },
        1: { halign: "right", fontStyle: "bold" },
      },
      margin: { left: MARGIN, right: MARGIN, bottom: FOOTER_GAP },
      tableWidth: "auto",
    });
    currentY = (doc.lastAutoTable?.finalY ?? currentY) + 9;
  }

  for (const section of sections) {
    if (!section.element) continue;

    // --- Every section starts on a fresh page ---
    doc.addPage();
    currentY = MARGIN;

    // Section title at the top of the new page.
    if (section.title) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(20, 20, 25);
      const sTitleLines = doc.splitTextToSize(section.title, contentWidth);
      doc.text(sTitleLines, MARGIN, currentY);
      currentY += sTitleLines.length * 6 + 2;

      doc.setDrawColor(225, 225, 230);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, currentY, pageWidth - MARGIN, currentY);
      currentY += 5;
    }

    // --- Capture and render the chart image ---
    let canvas: HTMLCanvasElement;
    try {
      canvas = await captureElement(section.element);
    } catch (err) {
      console.error("Error al capturar la gráfica para el PDF:", err);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(220, 60, 60);
      doc.text("No se pudo adjuntar la gráfica al reporte.", MARGIN, currentY);
      currentY += 10;
      // Still render the data table below if available.
      if (section.data && section.data.length > 0 && section.columns && section.columns.length > 0) {
        currentY += 5;
        currentY = renderDetailTable(doc, section, currentY, contentWidth, maxContentBottom, pageWidth);
      }
      continue;
    }

    // Scale chart to fit within the page width, but cap height so it
    // does not push the data table off the page.
    const maxChartHeight = (maxContentBottom - MARGIN) * 0.55; // reserve 45% for table
    let imgW = contentWidth;
    let imgH = (canvas.height * imgW) / canvas.width;
    if (imgH > maxChartHeight) {
      imgW = (maxChartHeight * imgW) / imgH;
      imgH = maxChartHeight;
    }

    currentY = addImageFitted(doc, canvas, MARGIN, currentY, contentWidth, maxContentBottom);
    currentY += 6;

    // --- Render the full data table below the chart ---
    if (section.data && section.data.length > 0 && section.columns && section.columns.length > 0) {
      currentY = renderDetailTable(doc, section, currentY, contentWidth, maxContentBottom, pageWidth);
    }
  }

  addPageFooter(doc, pageWidth, pageHeight);
  doc.save(filename);
};

export const collectReportSections = (
  container: HTMLElement | null | undefined
): ReportSection[] => {
  if (!container) return [];
  const cards = Array.from(container.querySelectorAll<HTMLElement>(".report-card"));
  return cards.map((el, index) => {
    let title = el.getAttribute("data-report-title") || undefined;
    if (!title) {
      const heading = el.querySelector("h4");
      if (heading) title = heading.textContent?.trim() || undefined;
    }
    if (!title) title = `Diagrama ${index + 1}`;

    // Extract tabular data from data attributes if present.
    let data: any[] | undefined;
    let columns: ReportSectionColumn[] | undefined;
    try {
      const dataAttr = el.getAttribute("data-report-data");
      if (dataAttr) data = JSON.parse(dataAttr);
      const colsAttr = el.getAttribute("data-report-columns");
      if (colsAttr) columns = JSON.parse(colsAttr);
    } catch {
      // Ignore malformed JSON — render chart-only page.
    }

    return { element: el, title, data, columns };
  });
};
