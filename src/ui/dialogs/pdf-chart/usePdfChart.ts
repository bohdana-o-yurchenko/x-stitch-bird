"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PdfContent } from "@/core/formats/pdfChart/content";
import type { KeyThread } from "@/core/formats/pdfChart/key";
import { parsePaletteId } from "@/core/formats/pdfChart/palette";
import type { ChartRead } from "@/core/formats/pdfChart/read";
import { firstStep, nextStep, type Step } from "@/core/formats/pdfChart/steps";
import { allSettled, settledRead, type ChartChoice } from "@/editor/actions/pdfChart";
import { useCommand, useEditor } from "../../hooks/editor";
import type { PdfPlace } from "../PdfViewer";
import { useCuts } from "./useCuts";
import type { Others } from "./useThreadSearch";

export interface PdfChartProps {
  file: File;
  content: PdfContent;
  read: ChartRead;
  onClose: () => void;
}

/** The dialog's state: the grids taken in, the chart read again with them, what was settled, and the steps taken. */
export function usePdfChart({ file, content, read: first, onClose }: PdfChartProps) {
  const run = useCommand();
  const [use, setUse] = useState<boolean[]>(() => first.grids.map((g) => g.use));
  const ed = useEditor();
  // grids taken in or out: the chart read again, off the main thread; the last reading shows meanwhile, with no step on
  const original = use.every((u, i) => u === first.grids[i]!.use);
  const [reread, setReread] = useState<{ use: boolean[]; read: ChartRead } | null>(null);
  useEffect(() => {
    if (original) return;
    let alive = true;
    void ed.jobs.run("readChart", { content, use }).then((r) => alive && setReread({ use, read: r }));
    return () => void (alive = false);
  }, [ed, use, original, content]);
  const read = original ? first : (reread?.read ?? first), reading = !original && reread?.use !== use;
  const [symbols, setSymbols] = useState<Record<string, ChartChoice<KeyThread>>>({});
  const [lines, setLines] = useState<Record<number, ChartChoice<string>>>({});
  const [fadedEmpty, setFadedEmpty] = useState(true);
  const settled = allSettled({ read, symbols, lines });
  const [trail, setTrail] = useState<Step[]>(() => [firstStep(first, allSettled({ read: first, symbols: {}, lines: {} }))]);
  const step = trail[trail.length - 1]!;
  // the key, once shown, stays a step: going back and on again shows it to look over
  const [keySeen, setKeySeen] = useState(step === "key");
  // the steps taken: each only when there is something to settle in it — asked again after each, as the grids
  // chosen change what there is
  const next = () => {
    const to = nextStep(step, read, !settled || keySeen);
    if (to === "key") setKeySeen(true);
    setTrail([...trail, to]);
  };
  const back = () => setTrail(trail.slice(0, -1));
  const open = () => {
    onClose();
    void run("file.openReadChart", { file, content, read, symbols, lines, fadedEmpty });
  };
  return {
    step, read, reading, settled, use, setUse, symbols, setSymbols, lines, setLines, fadedEmpty, setFadedEmpty, next, back, open,
    canGoBack: trail.length > 1,
    /** Colours the pattern will have, at the last step. */
    colours: step === "done" ? settledRead({ read, symbols, lines }).symbols.filter((x) => x.thread).length : 0,
  };
}

export interface KeyStepProps {
  file: File; content: PdfContent; read: ChartRead; fadedEmpty: boolean;
  symbols: Record<string, ChartChoice<KeyThread>>; setSymbols: (v: Record<string, ChartChoice<KeyThread>>) => void;
  lines: Record<number, ChartChoice<string>>; setLines: (v: Record<number, ChartChoice<string>>) => void;
}

/** The key step's state: the row being set up (a symbol's id, or `line:‹i›`), what's chosen so far, the PDF beside it. */
export function useKeyStep({ file, content, read, symbols, setSymbols, lines, setLines }: KeyStepProps) {
  // the organizer's colours named so far: the next number offered is a free one
  const taken = [...Object.values(symbols), ...Object.values(lines)].flatMap((c) => (c === "skip" ? [] : typeof c === "string" ? [c] : c.ids)).flatMap((id) => parsePaletteId(id) ?? []);
  const [open, setOpen] = useState<string | null>(() => read.symbols.find((x) => !x.thread)?.id ?? (read.lineStyles.some((x) => !x.thread) ? `line:${read.lineStyles.findIndex((x) => !x.thread)}` : null));
  const samples = useCuts(file, read.symbols.flatMap((x) => (x.sample ? [{ key: x.id, box: x.sample }] : [])), content.pages, 2400);
  const settled = settledRead({ read, symbols, lines });
  /** What the other rows use, as read or as chosen: brands or the organizer, per thread / bead. */
  const othersOf = (except: string): Others => {
    const o: Others = { brands: new Set(), organizer: new Set() };
    const add = (kind: "thread" | "bead", ids: string[]) => ids.forEach((id) => (parsePaletteId(id) ? o.organizer : o.brands).add(kind));
    read.symbols.forEach((x, i) => {
      const th = settled.symbols[i]?.thread;
      if (x.id !== except && th) add(th.kind, th.ids);
    });
    settled.lineStyles.forEach((x, i) => {
      if (`line:${i}` !== except && x.thread) add("thread", [x.thread]);
    });
    return o;
  };
  const picked = open && !open.startsWith("line:") ? read.symbols.findIndex((x) => x.id === open) : null;
  const known = read.symbols.filter((x) => x.thread).length;
  // the PDF to read the key from, at the place of the row being set up; the chart as it will be, a tab away
  const [view, setView] = useState<"pdf" | "chart">("pdf");
  const openSymbol = open && !open.startsWith("line:") ? read.symbols.find((x) => x.id === open) : null;
  const openLine = open?.startsWith("line:") ? read.lineStyles[Number(open.slice(5))] : null;
  const focus = openSymbol?.sample ?? openLine?.sample ?? null;
  const keyPage = read.symbols.find((x) => x.keyText && x.sample)?.sample ?? null;
  // the PDF stays where it was left — the Chart tab and back too
  const [place, setPlace] = useState<PdfPlace | null>(null);
  // a row opened (or closed) stays where it was clicked, though one above closes
  const list = useRef<HTMLDivElement>(null);
  const clicked = useRef<{ el: HTMLElement; top: number } | null>(null);
  const toggle = (key: string, el: HTMLElement) => {
    clicked.current = { el, top: el.getBoundingClientRect().top };
    setOpen(open === key ? null : key);
  };
  useLayoutEffect(() => {
    const c = clicked.current;
    clicked.current = null;
    if (c && list.current) list.current.scrollTop += c.el.getBoundingClientRect().top - c.top;
  }, [open]);
  /** A row settled: its thread (or left out), and the row closes. */
  const setSymbol = (id: string, c: ChartChoice<KeyThread>) => {
    setSymbols({ ...symbols, [id]: c });
    setOpen(null);
  };
  const setLine = (i: number, c: ChartChoice<string>) => {
    setLines({ ...lines, [i]: c });
    setOpen(null);
  };
  return { taken, open, samples, settled, allSet: allSettled({ read, symbols, lines }), othersOf, picked, known, view, setView, focus, focusRow: !!openSymbol?.keyText || !!openLine?.listed, keyPage, place, setPlace, list, toggle, setSymbol, setLine };
}
