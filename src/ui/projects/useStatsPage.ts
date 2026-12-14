"use client";

import { today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { yearStats } from "@/core/projects/stats";
import { useProgress } from "./Progress";
import { useProjectsPage } from "./useProjectsPage";

/**
 * My stats without their layout (mobile plan 2.3): which year or month the address asks for, and the figures of it.
 * `ready` false: the projects or their days aren't here yet (a skeleton). The laptop's page and the phone's both lay
 * this out.
 */
export function useStatsPage(param: string | null) {
  const page = useProjectsPage();
  const { projects, patterns } = page;
  const { byProject } = useProgress();
  const list = projects.items ? [...projects.items.values()] : null;
  const now = today();
  // `?month` = "2026-12": a calendar of that month (not a future one)
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) && param <= now.slice(0, 7) ? param : null;
  // null: all time
  const year = month ? Number(month.slice(0, 4)) : param === "all" ? null : Number(param) || Number(now.slice(0, 4));
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  if (!list || !byProject) return { ...page, ready: false as const, list, byProject, now, month, year, patternOf };
  const y = yearStats(list, byProject, year, now);
  const years = y.years.length ? y.years : [Number(now.slice(0, 4))];
  // a project keeps its colour across years: the series in the order projects were made
  const order = [...list].sort((a, b) => a.created - b.created);
  return {
    ...page, ready: true as const, list, byProject, now, month, year, patternOf, y, years,
    at: year === null ? -1 : years.indexOf(year),
    order,
    used: order.filter((p) => y.months.some((m) => m.byProject.get(p.id))),
    active: list.filter((p) => p.status === "active"),
  };
}
