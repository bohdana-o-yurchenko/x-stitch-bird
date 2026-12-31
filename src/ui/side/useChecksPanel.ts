"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { DEFAULT_CHECKS, type CheckOptions, type Finding } from "@/core/checks/checks";
import { cellLabel } from "@/core/grid/numbering";
import { readStored, writeStored } from "@/core/storedJson";
import { visibleFindings } from "@/editor/checks/checks";
import { useCommand, useEditorState } from "../hooks/editor";

const OPTIONS_KEY = "checks";

const savedOptions = (): CheckOptions =>
  readStored(OPTIONS_KEY, (stored) => {
    const v = (stored ?? {}) as Partial<CheckOptions>;
    return { holes: { ...DEFAULT_CHECKS.holes, ...v.holes }, lone: { ...DEFAULT_CHECKS.lone, ...v.lone }, symmetry: { ...DEFAULT_CHECKS.symmetry, ...v.symmetry } };
  });

/** A finding's group: its check, and for near symmetry the axis too. */
const groupOf = (f: Finding) => (f.check === "symmetry" ? `symmetry-${f.axis}` : f.check);

/** The checks to run (remembered), and what the last run found, grouped by check, with the one the chart is on. */
export function useChecksPanel() {
  const t = useTranslations("checks");
  const run = useCommand();
  const checks = useEditorState((st) => st.checks);
  const revision = useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const [o, setO] = useState(savedOptions);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const current = useRef<HTMLButtonElement>(null);
  const list = visibleFindings(checks), at = checks?.current ?? -1;
  const anyOn = o.holes.on || o.lone.on || o.symmetry.on;

  // braces: an effect must return nothing or a cleanup function, and scrollIntoView may return a promise
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [at]);

  // nothing found: said under the settings, which fill a low panel
  const nothing = !!checks && !list.length, results = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (nothing) results.current?.scrollIntoView({ block: "nearest" });
  }, [nothing, checks]);

  const change = (next: CheckOptions) => {
    setO(next);
    writeStored(OPTIONS_KEY, next);
  };
  const where = (i: number) => t("at", { x: cellLabel(p.grid, "x", i % p.w, p), y: cellLabel(p.grid, "y", (i / p.w) | 0, p) });
  const line = (f: Finding) =>
    f.check === "symmetry" ? `${where(f.cells[0]!)} ↔ ${where(f.cells[1]!)}` : f.cells.length > 1 ? `${where(f.cells[0]!)} · ${t("cells", { count: f.cells.length })}` : where(f.cells[0]!);
  const groups = [...new Set(list.map(groupOf))].map((g) => ({ g, open: !folded.has(g), items: list.map((f, i) => ({ f, i })).filter(({ f }) => groupOf(f) === g) }));

  return {
    o, change, anyOn, current, results, at, line, groups,
    /** What the last run found, or null before one. */
    found: checks ? { count: list.length, stale: checks.revision !== revision } : null,
    toggle: (g: string) => setFolded((f) => new Set(f.has(g) ? [...f].filter((x) => x !== g) : [...f, g])),
    runChecks: () => run("checks.run", o),
    close: () => run("checks.close"),
    prev: () => run("checks.prev"),
    next: () => run("checks.next"),
    go: (i: number) => run("checks.go", i),
    ignore: (id: string) => run("checks.ignore", id),
  };
}

export type ChecksPanelVM = ReturnType<typeof useChecksPanel>;
