"use client";

import { useEffect, useMemo, useState } from "react";
import { periodStats } from "@/core/projects/period";
import { monthStats, statsYears, yearStats } from "@/core/projects/stats";
import { shiftMonth } from "@/core/projects/statsMonths";
import type { Pointed } from "../charts/PeriodGraph";
import { useStatsBase } from "./useStatsBase";

/**
 * My stats without their layout: a month, a year and all time are one page, so one model. `st` null: the projects or their days
 * aren't here yet. What is pointed at — a project in its tile, a bar in the graph — is one for the whole page.
 */
export function useStatsPage(param: string | null) {
  const { list, byProject, fabricHex, now, month, year, ...page } = useStatsBase(param);
  const period = month ?? (year === null ? "all" : String(year));
  const st = useMemo(() => (list && byProject ? periodStats(list, byProject, period, now, fabricHex) : null), [list, byProject, period, now, fabricHex]);
  const years = useMemo(() => (list && byProject ? statsYears(list, byProject) : []), [list, byProject]);
  const thisYear = Number(now.slice(0, 4));

  const [sharing, setSharing] = useState(false);
  /** What the picture to share is drawn from, as it always was. */
  const shared = () => (!list || !byProject ? null
    : month ? { kind: "month" as const, stats: monthStats(list, byProject, month, now) }
    : { kind: "year" as const, stats: yearStats(list, byProject, year, now, fabricHex), year });

  // another period: nothing of it is pointed at yet
  const [at, setAt] = useState<{ period: string; to: Pointed }>({ period, to: null });
  const pointed = at.period === period ? at.to : null;
  useEffect(() => {
    if (!pointed) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setAt((was) => ({ ...was, to: null })); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pointed]);

  const first = years.length ? `${String(Math.min(...years)).padStart(4, "0")}-01` : now.slice(0, 7);
  return {
    ...page, list, now, month, year, st,
    years: years.length ? years : [thisYear],
    // the months around this one: none after today's, none before the first year
    prev: month && month > first ? shiftMonth(month, -1) : null,
    next: month && month < now.slice(0, 7) ? shiftMonth(month, 1) : null,
    sharing, setSharing, shared,
    pointed, point: (to: Pointed) => setAt({ period, to }),
  };
}
