"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { hasLines, type ChartPlan } from "@/core/formats/pdf/chartPdf";
import {
  applyPreset, chart, firstPageOf, hasContent, moveChart, presetOf,
  type ChartSpec, type PresetId, type PrintOptions,
} from "@/core/formats/pdf/printOptions";
import { chartPdfPage, chartPdfPlan, exportChartPdf } from "@/editor/actions/importExport";
import { loadPrintOptions } from "@/editor/printOptions";
import { renderPdfPage } from "@/platform/pdf";
import { useEditor, useEditorState } from "../hooks/editor";

/** Long side of the preview page, in pixels: the symbols readable, quick to draw. */
const SIDE = 1500;
/** The pages are planned and the page drawn again this long after the last change. */
const WAIT = 300;
/** "Making the PDF…" is there at least so long, and ends full: a quick file would only flash it. */
const SEEN = 600, FULL = 250;

const changes = <T extends object>(cur: T, patch: Partial<T>) => (Object.keys(patch) as (keyof T)[]).some((k) => cur[k] !== patch[k]);

/** The Print dialog's settings, the preview of the page looked at, and making the file. */
export function usePrint(onClose: () => void) {
  const ed = useEditor();
  const doc = useEditorState((st) => st.doc);
  const instructions = !!doc.meta.instructions?.trim(), lined = useMemo(() => hasLines(doc), [doc]);
  const [o, setO] = useState<PrintOptions>(loadPrintOptions);
  const [open, setOpen] = useState<number>(0);
  /** A name for each chart, while the dialog is open: a moved one is the same one. */
  const [ids, setIds] = useState(() => o.charts.map((_, i) => i));
  /** How many times a set was picked: its charts are simply there. */
  const [sets, setSets] = useState(0);
  const preset = presetOf(o), ok = hasContent(o, instructions);
  // the one chosen already, pressed again: nothing to make again
  const set = (patch: Partial<PrintOptions>) => setO((cur) => (changes(cur, patch) ? { ...cur, ...patch } : cur));
  const setChart = (i: number, patch: Partial<ChartSpec>) => setO((cur) => (changes(cur.charts[i]!, patch) ? { ...cur, charts: cur.charts.map((c, j) => (j === i ? { ...c, ...patch } : c)) } : cur));
  /** Everything planned and drawn once more. */
  const again = () => setO((cur) => ({ ...cur }));
  /** `f` for the charts, `g` the same for their names. */
  const charts = (f: (list: ChartSpec[]) => ChartSpec[], g: (names: number[], fresh: number) => number[]) => {
    setO((cur) => ({ ...cur, charts: f([...cur.charts]) }));
    setIds((names) => g([...names], Math.max(-1, ...names) + 1));
  };
  const pickPreset = (id: PresetId) => {
    const next = applyPreset(o, id);
    setO(next);
    setIds(next.charts.map((_, i) => i));
    setSets((n) => n + 1);
    setOpen(0);
  };
  const addChart = () => {
    charts((list) => [...list, chart("contrast", lined ? "contrast" : "hidden")], (names, fresh) => [...names, fresh]);
    setOpen(o.charts.length);
  };
  const duplicate = (i: number) => {
    charts((list) => (list.splice(i + 1, 0, { ...list[i]! }), list), (names, fresh) => names.toSpliced(i + 1, 0, fresh));
    setOpen(i + 1);
  };
  const move = (i: number, d: number) => {
    charts((list) => moveChart(list, i, d), (names) => moveChart(names, i, d));
    setOpen(i + d);
  };
  const remove = (i: number) => {
    charts((list) => list.filter((_, j) => j !== i), (names) => names.filter((_, j) => j !== i));
    setOpen(-1);
  };

  // the plan (page count, each chart's pages), a moment after the last change
  const [planned, setPlanned] = useState<{ plan: ChartPlan; of: PrintOptions } | null>(null), plan = planned?.plan ?? null;
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (!ok) return;
    const timer = setTimeout(() => {
      const next = chartPdfPlan(ed, o);
      setPlanned({ plan: next, of: o });
      setPage((n) => Math.min(n, next.total));
    }, WAIT);
    return () => clearTimeout(timer);
  }, [ed, o, ok]);
  /** A setting was changed, how many pages there are now isn't known yet. */
  const recount = ok && !!planned && planned.of !== o;
  const total = ok ? (plan?.total ?? 0) : 0;
  /** A chart's settings opened (its pages shown) or folded. */
  const toggle = (i: number) => {
    const isOpen = open === i;
    setOpen(isOpen ? -1 : i);
    if (!isOpen) setPage(plan ? firstPageOf(plan, i) : 1);
  };

  // the page looked at, made on its own and drawn; a newer one makes an older result count for nothing
  const [drawn, setDrawn] = useState<{ src: string; plan: ChartPlan; page: number } | null>(null), image = drawn?.src ?? null;
  const [missed, setMissed] = useState<{ plan: ChartPlan; page: number } | null>(null);
  const isNow = (x: { plan: ChartPlan; page: number } | null) => !recount && x?.plan === plan && x?.page === page;
  /** This page couldn't be drawn; until it is tried again. */
  const failed = isNow(missed);
  /** The page seen isn't the one asked for: it stays, paler, from the change till the new one is in. */
  const stale = !!drawn && !failed && !isNow(drawn);
  const made = useRef(0);
  useEffect(() => {
    if (!plan || !ok) return;
    const n = ++made.current;
    void (async () => {
      try {
        const bytes = await chartPdfPage(ed, o, page);
        const r = await renderPdfPage(new Blob([bytes as BlobPart], { type: "application/pdf" }), 1, SIDE);
        if (n !== made.current) return;
        setDrawn({ src: URL.createObjectURL(r.blob), plan, page });
      } catch (e) {
        console.error(e);
        if (n === made.current) setMissed({ plan, page });
      }
    })();
    // the settings are in the plan: drawn again when it's made again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, page]);
  // the page shown before is let go once the next is in
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const old = shown.current;
    shown.current = image;
    if (old && old !== image) URL.revokeObjectURL(old);
  }, [image]);
  useEffect(() => () => void (shown.current && URL.revokeObjectURL(shown.current)), []);

  // making the file: page by page, Stop cancels
  const [building, setBuilding] = useState<{ done: number; total: number } | null>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const download = async () => {
    const controller = new AbortController();
    stop.current = controller;
    setBuilding({ done: 0, total });
    const from = performance.now();
    const result = await exportChartPdf(ed, o, { signal: controller.signal, progress: (done, all) => setBuilding({ done, total: all }) });
    if (result === "done" && !controller.signal.aborted) {
      setBuilding((b) => ({ done: b?.total ?? total, total: b?.total ?? total }));
      await new Promise((r) => setTimeout(r, Math.max(FULL, SEEN - (performance.now() - from))));
      // closed meanwhile: it closed itself
      if (controller.signal.aborted) return;
    }
    stop.current = null;
    setBuilding(null);
    if (result === "done") onClose();
  };
  const cancel = () => stop.current?.abort();
  const close = () => {
    cancel();
    onClose();
  };

  const go = (d: number) => setPage((p) => Math.min(Math.max(1, p + d), total || 1));
  return { w: doc.w, o, ids, sets, set, setChart, instructions, lined, open, toggle, preset, pickPreset, addChart, duplicate, move, remove, ok, plan, page, total, recount, go, image, stale, failed, again, building, download, cancel, close };
}

export type PrintVM = ReturnType<typeof usePrint>;
