import { computeUsage, entryCount, partialCount } from "@/core/calculator/usage";
import { exportCsv } from "@/core/formats/csv/exportCsv";
import { NewerFileError, parsePattern } from "@/core/formats/json/parse";
import { serializePattern, XBIRD_VERSION, type FileVersion, type PatternFile } from "@/core/formats/json/serialize";
import type { Translate } from "@/core/labels/keyLabel";
import { exportOxs } from "@/core/formats/oxs/exportOxs";
import { chartPdf, planChartPdf } from "@/core/formats/pdf/chartPdf";
import type { CanvasLike } from "@/core/formats/pdf/pdfCanvas";
import type { PrintOptions } from "@/core/formats/pdf/printOptions";
import { checkPatternKeeper, patternKeeperPdf, type PdfFonts } from "@/core/formats/pdf/patternKeeper";
import { patternFromAttachments } from "@/core/formats/pdf/patternAttachment";
import { SYMBOL_INKS, symbolColours } from "@/core/formats/pdf/symbolColours";
import { TEXT_FONTS } from "@/core/formats/pdf/textFonts";
import { importOxs, type OxsImportOptions } from "@/core/formats/oxs/importOxs";
import { looksLikeXsd } from "@/core/formats/xsd/readXsd";
import { importXsd } from "@/core/formats/xsd/importXsd";
import type { QuantizeResult } from "@/core/imageToPattern/quantize";
import { formatLabel, keyLabelData } from "@/core/labels/keyLabel";
import { addEntry } from "@/core/pattern/keyEntries";
import { startClear } from "@/core/pattern/cloth";
import { createPattern, newPatternId } from "@/core/pattern/createPattern";
import { type Palette, type PaletteSlot } from "@/core/pattern/palette";
import { SYMBOL_FONT } from "@/core/symbols/symbolFont";
import type { Pattern } from "@/core/pattern/types";
import type { UnderlayData } from "@/core/underlay/underlay";
import { renderChartImage, type ImageView, type KeyLine } from "@/render/exportChart";
import { defaultCanvasTheme, type CanvasTheme } from "@/render/theme";
import type { Ctx } from "@/render/primitives/cells";
import { strokeLineStyle } from "@/render/primitives/lineStyles";
import { downloadFile, isImageFile, isPatternFile, isPdfFile, readText } from "@/platform/files";
import { pdfAttachments, pdfContent } from "@/platform/pdf";
import { PATTERN_EXT, safeName } from "./fileNames";
export { PATTERN_EXT, safeName };
import { canvasToBlob, downscaleToBlob, loadImage } from "@/platform/images";
import { patternFits, photoFits } from "../images/photoRoom";
import { pictureIn } from "../images/pictureIn";
import { accountPatternApi } from "@/persistence";
import type { Editor } from "../createEditor";
import type { SamePatternChoice, UnmatchedChoice } from "../store/editorStore";
import { loadPattern } from "./pattern";
import { loadPrintOptions, savePrintOptions } from "../printOptions";

/** "pattern": our own file — the pattern, key, reference windows and underlay, as text in a `.xbird` file. */
export type ExportFormat = "png-both" | "png-symbols" | "png-symbols-ink" | "png-color" | "png-stitched" | "csv" | "oxs" | "pattern";

/** Extension of our own pattern files. Older files ended in `.json`; they hold the same text and still open. */


function offer(ed: Editor, filename: string, data: string | Blob, ext: string) {
  try {
    downloadFile(filename, data);
    ed.toast("toasts.downloaded", { name: filename });
  } catch {
    if (typeof data === "string") ed.openDialog({ type: "textFallback", ext, text: data });
  }
}

export const keyLines = (ed: Editor): KeyLine[] => keyLinesOf(ed.doc, ed.state.palette, ed.t);

/** The key under a chart image: each entry used, its label and count (outside the editor too). */
export function keyLinesOf(p: Pattern, palette: Palette, t: Translate): KeyLine[] {
  const usage = computeUsage(p).perEntry;
  return p.key.flatMap((e, i) => {
    const count = entryCount(usage.get(i)) + partialCount(usage.get(i));
    const slot = palette[i];
    if (!e || !i || !count || !slot) return [];
    return [{ slot, ...formatLabel(keyLabelData(p, e), t), count }];
  });
}

/** The PDF symbol chart's inks (symbolColours.ts): the few entries it prints red, green or blue, by palette slot. */
function printInks(p: Pattern, palette: Palette): Map<PaletteSlot, string> {
  const inks = new Map<PaletteSlot, string>();
  for (const [k, c] of symbolColours(p)) if (c !== "black" && palette[k]) inks.set(palette[k], SYMBOL_INKS[c]);
  return inks;
}

export async function exportAs(ed: Editor, format: ExportFormat) {
  const p = ed.doc, base = safeName(p);
  if (format === "pattern") {
    return offer(ed, `${base}.${PATTERN_EXT}`, JSON.stringify(await patternFile(ed)), PATTERN_EXT);
  }
  if (format === "oxs") {
    offer(ed, `${base}.oxs`, exportOxs(p), "oxs");
    // the first time: a tip on checking what your app reads of it (SPEC §15.51)
    return void ed.store.setState({ pendingTip: "oxsCheck" });
  }
  if (format === "csv") return offer(ed, `${base}-shopping-list.csv`, exportCsv(p, await ed.jobs.run("shopping", p), ed.t), "csv");
  const image = await chartImageOf(p, ed.state.palette, format, { ...ed.theme, accent: defaultCanvasTheme.accent }, ed.t);
  offer(ed, image.name, image.blob, "png");
}

export type ImageFormat = "png-both" | "png-symbols" | "png-symbols-ink" | "png-color" | "png-stitched";

/** A chart or preview image with its key (SPEC §15.27), and its file's name — in the editor or out of it. */
export async function chartImageOf(p: Pattern, palette: Palette, format: ImageFormat, theme: CanvasTheme, t: Translate): Promise<{ name: string; blob: Blob }> {
  const view: ImageView = format === "png-color" ? "color" : format === "png-stitched" ? "stitched" : format === "png-symbols" || format === "png-symbols-ink" ? "symbols" : "both";
  const byline = [p.meta.designer, p.meta.copyright && `© ${p.meta.copyright}`].filter(Boolean).join(" · ") || undefined;
  // the same line as at the end of the PDFs and the CSV, in the interface's language
  const footer = `${t("csv.generatedBy", { url: t("app.url") })} · ${t("app.glory")}`;
  const canvas = renderChartImage(p, palette, view, theme, { heading: t("png.keyHeading", { name: p.name }), byline, key: keyLinesOf(p, palette, t), footer, symbolInks: format === "png-symbols-ink" ? printInks(p, palette) : undefined });
  const suffix = view === "stitched" ? "-stitched" : view === "color" ? "-preview" : format === "png-symbols-ink" ? "-chart-print" : "-chart";
  return { name: `${safeName(p)}${suffix}.png`, blob: await canvasToBlob(canvas) };
}

/** The fonts every PDF embeds: chart symbols and the text font (regular, bold). */
export async function pdfFonts(): Promise<PdfFonts> {
  const load = async (url: string) => new Uint8Array(await (await fetch(url)).arrayBuffer());
  const [symbols, regular, bold, cyrRegular, cyrBold] = await Promise.all([SYMBOL_FONT.url, TEXT_FONTS.regular.url, TEXT_FONTS.bold.url, TEXT_FONTS.cyrRegular.url, TEXT_FONTS.cyrBold.url].map(load));
  return { symbols: symbols!, regular: regular!, bold: bold!, cyrRegular: cyrRegular!, cyrBold: cyrBold! };
}

async function offerPdf(ed: Editor, filename: string, make: (fonts: PdfFonts) => Promise<Uint8Array>) {
  try {
    const pdf = await make(await pdfFonts());
    offer(ed, filename, new Blob([pdf as BlobPart], { type: "application/pdf" }), "pdf");
  } catch (e) {
    console.error(e);
    ed.toast("toasts.pdfFailed");
  }
}

/**
 * PDF for Pattern Keeper (SPEC §15.10): only what it can track. When the pattern has more, a dialog explains first;
 * `confirmed` skips it.
 */
export async function exportPatternKeeper(ed: Editor, confirmed = false) {
  const p = ed.doc, report = checkPatternKeeper(p);
  if (!report.supported.size) return ed.toast("toasts.pkNothing");
  if (report.issues.length && !confirmed) return ed.openDialog({ type: "patternKeeper", issues: report.issues });
  await offerPdf(ed, `${safeName(p)}-pattern-keeper.pdf`, (fonts) => patternKeeperPdf(p, report, { fonts }));
}

/** The PDF chart to print and read (SPEC §15.10b) as these print settings make it (§15.10c). */
function chartOptions(ed: { t: Translate }, print: PrintOptions) {
  // backstitch in the screen's own line styles
  return { t: ed.t, print, lineStyle: (g: CanvasLike, x1: number, y1: number, x2: number, y2: number, w: number, u: number, sym: string) => strokeLineStyle(g as unknown as Ctx, x1, y1, x2, y2, w, u, sym) };
}

/** A pattern's chart to print, outside the editor: with the settings used last. */
export const chartPdfOf = async (p: Pattern, t: Translate): Promise<Blob> => new Blob([(await chartPdf(p, { ...chartOptions({ t }, loadPrintOptions()), fonts: await pdfFonts() })) as BlobPart], { type: "application/pdf" });

/** The file planned, nothing drawn: the page count and each chart's pages, for the Print dialog. */
export const chartPdfPlan = (ed: Editor, print: PrintOptions) => planChartPdf(ed.doc, chartOptions(ed, print));

/** The fonts, loaded once for the previews (the file itself loads them again, so a failure there is its own). */
let previewFonts: Promise<PdfFonts> | null = null;

/** One page of the PDF chart, as a PDF of its own: the Print dialog's preview (page from 1). */
export async function chartPdfPage(ed: Editor, print: PrintOptions, page: number): Promise<Uint8Array> {
  const fonts = await (previewFonts ??= pdfFonts().catch((e) => ((previewFonts = null), Promise.reject(e))));
  return chartPdf(ed.doc, { ...chartOptions(ed, print), fonts, only: page });
}

/**
 * The PDF chart to print (SPEC §15.10b, §15.10c): without settings, the Print dialog opens to choose them; with
 * them, the file is made — page by page, `progress` told, `signal` cancels — saved, and the settings remembered.
 * Says "done", "cancelled" or "failed".
 */
export async function exportChartPdf(ed: Editor, print?: PrintOptions, run: { progress?: (done: number, total: number) => void; signal?: AbortSignal } = {}): Promise<"done" | "cancelled" | "failed" | void> {
  const p = ed.doc;
  if (!p.key.some(Boolean)) return ed.toast("toasts.needKeyEmpty");
  if (!print) return ed.openDialog({ type: "print" });
  savePrintOptions(print);
  try {
    const pdf = await chartPdf(p, { ...chartOptions(ed, print), fonts: await pdfFonts(), onProgress: run.progress, signal: run.signal });
    offer(ed, `${safeName(p)}-chart.pdf`, new Blob([pdf as BlobPart], { type: "application/pdf" }), "pdf");
    return "done";
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    console.error(e);
    ed.toast("toasts.pdfFailed");
    return "failed";
  }
}

/** Everything a .xbird file holds: the pattern, its reference windows, underlay and versions. */
export async function patternFile(ed: Editor): Promise<PatternFile> {
  const underlay = ed.underlay.data ? await ed.images.underlayToFile(ed.underlay.data) : undefined;
  const versions = await ed.snapshots.exportFile();
  return { ...serializePattern(ed.doc), xbird: XBIRD_VERSION, refs: await ed.references.exportFile(), underlay, ...(versions.length ? { versions } : {}), saved: Date.now() };
}

/** Read a .xbird (or older .json), .oxs or Pattern Maker .xsd file into a pattern — told apart by content; throws on anything else. */
export async function readPatternFile(ed: Editor, file: File, opts?: OxsImportOptions) {
  return readPatternFileWith(ed.state.symbols, file, opts);
}

/** As `readPatternFile`, with the symbols to give the colours (outside the editor: the library adding a file). */
export async function readPatternFileWith(symbols: readonly string[], file: File, opts?: OxsImportOptions): Promise<{ pattern: Pattern; refs: unknown[] | null; underlay: UnderlayData | null; versions: FileVersion[]; simplified: number; unmatched: number; saved?: number; xbird?: boolean }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (looksLikeXsd(bytes)) {
    const { pattern, report } = importXsd(bytes, symbols, { ...opts, name: file.name.replace(/\.[^.]+$/, "") });
    return { pattern, refs: null, underlay: null, versions: [], simplified: report.simplified, unmatched: report.unmatched };
  }
  const text = await readText(file);
  if (text.startsWith("<")) {
    const { pattern, report } = importOxs(text, symbols, opts);
    return { pattern, refs: null, underlay: null, versions: [], simplified: report.simplified, unmatched: report.unmatched };
  }
  const raw = JSON.parse(text) as PatternFile;
  const saved = Number(raw?.saved);
  return { ...parsePattern(raw, symbols), simplified: 0, unmatched: 0, xbird: true, ...(saved > 0 ? { saved } : {}) };
}

/**
 * Signed in, a .xbird of a pattern already here (SPEC §15.43). Just as it is here: that one opens. Otherwise the user
 * says: the file replaces theirs (theirs kept in its Versions), comes in as a new pattern, or doesn't. False: stop.
 */
async function settleSamePattern(ed: Editor, pattern: Pattern, saved: number | undefined): Promise<boolean> {
  const mine = (await ed.persistence.patterns.list().catch(() => [])).find((s) => s.id === pattern.id);
  if (!mine) return true;
  const stored = await ed.persistence.patterns.load(pattern.id).catch(() => null);
  const current = ed.doc.id === pattern.id ? serializePattern(ed.doc) : stored;
  let same = false;
  try {
    same = !!current && JSON.stringify(serializePattern(parsePattern(current, ed.state.symbols).pattern)) === JSON.stringify(serializePattern(pattern));
  } catch {}
  if (same) {
    if (ed.doc.id !== pattern.id) await openFromLibrary(ed, pattern.id, false);
    ed.toast("toasts.alreadyHave", { name: mine.name });
    return false;
  }
  const age = saved === undefined ? "other" : mine.updatedAt > saved ? "older" : "newer";
  const choice = await new Promise<SamePatternChoice>((answer) => ed.openDialog({ type: "samePattern", name: mine.name, age, answer }));
  if (!choice) return false;
  if (choice.kind === "new") {
    pattern.id = newPatternId();
    pattern.name = choice.name;
  } else if (current) await ed.snapshots.addVersion(current, "import");
  return true;
}

export async function loadFile(ed: Editor, file: File) {
  try {
    let read = await readPatternFile(ed, file);
    // an .oxs with colours no brand here has (SPEC §15.52): kept as one's own threads, or the project's own palette
    if (read.unmatched) {
      const where = await new Promise<UnmatchedChoice>((answer) => ed.openDialog({ type: "unmatchedColours", count: read.unmatched, answer }));
      if (!where) return;
      if (where === "project") read = await readPatternFile(ed, file, { unmatched: "project" });
    }
    const { pattern, refs, underlay, versions, simplified, saved, xbird } = read;
    // a pattern the account (or this device) doesn't have yet is a new one: only while there's room (QW5)
    const known = pattern.id && (await ed.persistence.patterns.list().catch(() => [])).some((p) => p.id === pattern.id);
    if (!known && !(await patternFits(ed))) return;
    if (xbird && ed.state.account && !(await settleSamePattern(ed, pattern, saved))) return;
    loadPattern(ed, pattern, refs as never, underlay);
    // straight into the library, like a pattern opened from it: listed under Open saved right away
    ed.autosave.markSaved();
    void saveToLibrary(ed, { quiet: true });
    await ed.snapshots.importFile(pattern.id, versions);
    ed.toast(simplified ? "toasts.loadedReport" : "toasts.loaded", { name: file.name, count: simplified });
  } catch (e) {
    console.error(e);
    ed.toast(e instanceof NewerFileError ? "toasts.newerFile" : "toasts.badFile");
  }
}

/**
 * New ▸ From a PDF chart… (SPEC §15.46–§15.48). A PDF this app made carries its pattern: it comes back exactly. Another
 * app's chart is read — its grids, symbols and key — and the steps settle the rest (`pdfChart`). Either way a new
 * pattern. Nothing read: said, with the way to trace it instead.
 */
export async function loadPdfPattern(ed: Editor, file: File) {
  if (!(await patternFits(ed))) return;
  let pattern: Pattern;
  try {
    const doc = patternFromAttachments(await pdfAttachments(file));
    if (!doc) {
      ed.toast("toasts.readingPdf");
      const content = await pdfContent(file), read = await ed.jobs.run("readChart", { content });
      return ed.openDialog(read.symbols.length ? { type: "pdfChart", file, content, read } : { type: "pdfUnreadable", file });
    }
    pattern = parsePattern(doc, ed.state.symbols).pattern;
  } catch (e) {
    console.error(e);
    if (e instanceof NewerFileError) return ed.toast("toasts.newerFile");
    return ed.openDialog({ type: "pdfUnreadable", file });
  }
  // like an .oxs: always a pattern of its own
  pattern.id = newPatternId();
  loadPattern(ed, pattern);
  ed.autosave.markSaved();
  void saveToLibrary(ed, { quiet: true });
  ed.toast("toasts.loaded", { name: file.name });
}

/** The file each opened photo came from: kept as the reference window's photo, as it came. */
const sourceFiles = new WeakMap<HTMLImageElement, Blob>();

export async function openImageDialog(ed: Editor, picked: File) {
  // a picture becomes a new pattern: only while the account has room for one (QW5)
  if (!(await patternFits(ed))) return;
  const file = await pictureIn(ed, picked);
  if (!file) return;
  try {
    const image = await loadImage(file);
    sourceFiles.set(image, file);
    ed.openDialog({ type: "imageImport", image });
  } catch {
    ed.toast("toasts.badImage");
  }
}

export function handleDrop(ed: Editor, files: File[]) {
  const pattern = files.find(isPatternFile), image = files.find((f) => isImageFile(f) || isPdfFile(f));
  if (pattern) return void ed.commands.run("file.load", pattern);
  if (image) return ed.openDialog({ type: "dropChoice", file: image });
  ed.toast("toasts.dropHint");
}

/** Image → pattern result becomes a new pattern: one full-cross entry per colour (SPEC §12.3). */
export function createFromImage(ed: Editor, r: QuantizeResult, image: HTMLImageElement, keepReference: boolean) {
  const old = ed.doc, strands = old.strands || 2;
  const p = startClear(createPattern(r.w, r.h, "Image pattern"));
  p.count = 14;
  p.strands = strands;
  p.blends = { ...old.blends };
  const keys = new Map<string, number>();
  r.cells.forEach((id, i) => {
    if (!id) return;
    let k = keys.get(id);
    if (!k) keys.set(id, (k = addEntry(p, { t: "thread", src: id, n: id.startsWith("blend:") ? null : strands, st: "full" }, ed.state.symbols)));
    p.layers.stitches[i] = k;
  });
  loadPattern(ed, p, []);
  ed.toast("toasts.imageCreated", { count: keys.size });
  if (keepReference)
    void (sourceFiles.has(image) ? Promise.resolve(sourceFiles.get(image)!) : downscaleToBlob(image, Infinity, 0.95))
      // no room in the account for it: the pattern is made, the photo window isn't (SPEC §15.35)
      .then(async (b) => ((await photoFits(ed, b)) ? b : Promise.reject(new Error("no room"))))
      .then((b) => ed.images.put(b))
      .then((id) => ed.references.add({ image: id, name: ed.t("references.photo"), grid: true }))
      .catch(() => {});
}

/** Into the saved patterns (and the account, signed in). `quiet`: the automatic save — no toast unless it fails. */
export async function saveToLibrary(ed: Editor, o: { quiet?: boolean } = {}) {
  // made off the main thread; the pattern as it is now (the job takes its copy before this returns)
  const revision = ed.state.docRevision, made = ed.serialized.later();
  if (!o.quiet) ed.autosave.markSaved();
  ed.store.setState({ saveState: "saving" });
  const doc = await made.catch(() => ed.serialized.now());
  // following another window: nothing of this one's goes to the account (SPEC §15.34)
  const r = await ed.persistence.patterns.save(doc, ed.live.readOnly ? { localOnly: true } : ed.live.saveOptions());
  if (r.ok && r.conflict && doc.id === ed.doc.id) ed.live.refused(r.conflict);
  if (r.ok && r.rev !== undefined && doc.id === ed.doc.id) ed.live.saved(r.rev, revision);
  // the account has its most patterns: this one stays in the browser; said once per pattern (SPEC §15.35)
  if (r.ok && r.limit && !limitSaid.has(doc.id)) {
    limitSaid.add(doc.id);
    ed.toast("toasts.patternLimit", { max: r.limit });
  }
  if (r.ok && r.tooBig && !limitSaid.has(doc.id)) {
    limitSaid.add(doc.id);
    ed.toast("toasts.patternTooBig", { name: doc.name });
  }
  if (r.ok) {
    ed.store.setState({ savedAt: Date.now(), saveState: r.limit ? "full" : r.tooBig ? "tooBig" : r.account === false ? "offline" : "saved" });
    if (!o.quiet) ed.toast(ed.state.account ? "toasts.savedAccount" : "toasts.savedLocal", { name: doc.name });
    // signed in: the account also gets a small colour preview, for the list of patterns — not on every save
    if (r.account && Date.now() - (previewAt.get(doc.id) ?? 0) > PREVIEW_EVERY) {
      previewAt.set(doc.id, Date.now());
      void uploadPreview(ed).catch(() => previewAt.delete(doc.id));
    }
  } else {
    ed.store.setState({ saveState: null });
    ed.toast(r.reason === "quota" ? "toasts.tooLarge" : "toasts.saveFailed");
  }
}

/** Patterns already told they don't fit in the account. */
const limitSaid = new Set<string>();

/** The account's preview of a pattern is redrawn at most this often while it's being edited. */
const PREVIEW_EVERY = 60_000;
const previewAt = new Map<string, number>();

/** A small colour picture of the chart (~240 px on its long side) for the account's list of patterns. */
async function uploadPreview(ed: Editor) {
  const p = ed.doc, cell = Math.max(1, Math.floor(240 / Math.max(p.w, p.h)));
  const canvas = renderChartImage(p, ed.state.palette, "color", ed.theme, { heading: "", key: [] }, cell);
  await accountPatternApi.putPreview(p.id, await canvasToBlob(canvas));
}

export async function openFromLibrary(ed: Editor, id: string, say = true) {
  const doc = await ed.persistence.patterns.load(id);
  if (!doc) return ed.toast("toasts.openFailed");
  try {
    const { pattern } = parsePattern(doc, ed.state.symbols);
    loadPattern(ed, pattern);
    ed.autosave.markSaved();
    if (say) ed.toast("toasts.opened", { name: pattern.name });
  } catch {
    ed.toast("toasts.openFailed");
  }
}
