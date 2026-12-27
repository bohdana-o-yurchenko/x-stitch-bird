"use client";

import type { Project } from "@/core/projects/projects";
import { LogToday } from "../common/LogToday";
import { useQuickLog } from "./useQuickLog";

/** Today's crosses of a project, typed and added. */
export function LogTodaySection({ p, row, word, onDone }: { p: Project; row?: boolean; word?: "side" | "top"; onDone?: () => void }) {
  const q = useQuickLog(p, onDone);
  return <LogToday value={q.v} onChange={q.setV} by={q.byPct ? "percent" : "crosses"} onBy={q.hasTotal ? q.setBy : undefined} adds={q.n} busy={q.busy} onAdd={() => void q.add()} row={row} word={word} />;
}
