"use client";

import type { Project } from "@/core/projects/projects";
import { QuickLogView } from "./QuickLogView";
import { useQuickLog } from "./useQuickLog";

/** Today's crosses, typed and added. */
export function QuickLogSection({ p, compact }: { p: Project; compact?: boolean }) {
  const q = useQuickLog(p);
  return <QuickLogView id={p.id} compact={compact} v={q.v} onChange={q.setV} pct={q.pct} onPct={q.setPct} hasTotal={q.hasTotal} byPct={q.byPct} value={q.value} n={q.n} ok={q.ok} onAdd={() => void q.add()} />;
}
