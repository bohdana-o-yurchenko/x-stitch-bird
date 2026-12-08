import type { PatternExport } from "@/editor/library";
import type { MenuItem } from "./widgets";

/** One of the ways a finished pattern leaves the app (SPEC §15.27): what the Export items do. */
export type ExportChoice = PatternExport;

/**
 * The Export items — the editor's Pattern ▾ and a project's own pattern (SPEC §15.92) say them the same way: the PDF
 * chart, Pattern Keeper's PDF, chart and preview images, the shopping list, the .oxs. `t` is the `fileMenu` messages.
 */
export function exportItems(t: (key: string) => string, pick: (c: ExportChoice) => void, o: { pdfHint?: string } = {}): MenuItem[] {
  const go = (c: ExportChoice) => () => pick(c);
  return [
    // outside the editor there's no Print dialog: the PDF is made at once (`pdfHint` says how)
    { id: "pdfChart", label: t("pdfChart"), hint: o.pdfHint ?? t("pdfChartHint"), onClick: go("pdfChart") },
    { id: "pdfPk", label: t("pdfPk"), hint: t("pdfPkHint"), onClick: go("pdfPk") },
    { id: "pngCharts", label: t("pngCharts"), items: [
      { label: t("pngBoth"), onClick: go("png-both") },
      { label: t("pngSymbols"), onClick: go("png-symbols") },
      { label: t("pngSymbolsInk"), hint: t("pngSymbolsInkHint"), onClick: go("png-symbols-ink") },
    ] },
    { id: "pngPreviews", label: t("pngPreviews"), items: [
      { label: t("pngColor"), onClick: go("png-color") },
      { label: t("pngStitched"), onClick: go("png-stitched") },
    ] },
    { id: "csv", label: t("csv"), onClick: go("csv") },
    { id: "oxs", label: t("oxs"), hint: t("oxsHint"), onClick: go("oxs") },
  ];
}
