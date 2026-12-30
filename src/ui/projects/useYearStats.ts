"use client";

import { yearStats } from "@/core/projects/stats";
import { useStatsBase } from "./useStatsBase";

/** A year of stitching, or all of it (a month's address: its year), for the phone's page until it is redesigned (M4). */
export function useYearStats(param: string | null) {
  const { allowed, list, byProject, fabricHex, now, year } = useStatsBase(param);
  if (!list || !byProject) return { allowed, ready: false as const };
  const y = yearStats(list, byProject, year, now, fabricHex);
  // a project keeps its colour across years: the series in the order projects were made
  const used = [...list].sort((a, b) => a.created - b.created).filter((p) => y.months.some((m) => m.byProject.get(p.id)));
  return { allowed, ready: true as const, year, y, years: y.years.length ? y.years : [Number(now.slice(0, 4))], used };
}
