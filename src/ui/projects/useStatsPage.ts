"use client";

import { useEffect, useState } from "react";
import { lookHex, type Fabric } from "@/core/fabrics/fabrics";
import { today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { monthStats, yearStats } from "@/core/projects/stats";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import { useProgress } from "./useProgress";
import { shiftMonth } from "@/core/projects/statsMonths";
import { useProjectsPage } from "./useProjectsPage";

/**
 * My stats without their layout (mobile plan 2.3): which year or month the address asks for, and the figures of it.
 * `ready` false: the projects or their days aren't here yet (a skeleton). The laptop's page and the phone's both lay
 * this out.
 */
export function useStatsPage(param: string | null) {
  const page = useProjectsPage();
  const [sharing, setSharing] = useState(false);
  // one's own fabrics, for the colours of the year's
  const [own, setOwn] = useState<Fabric[]>(() => ownFabrics.peek() ?? []);
  useEffect(() => void ownFabrics.list().then((l) => l && setOwn(l)), []);
  const { projects, patterns } = page;
  const { byProject } = useProgress();
  const list = projects.items ? [...projects.items.values()] : null;
  const now = today();
  // `?month` = "2026-12": a calendar of that month (not a future one)
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) && param <= now.slice(0, 7) ? param : null;
  // null: all time
  const year = month ? Number(month.slice(0, 4)) : param === "all" ? null : Number(param) || Number(now.slice(0, 4));
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  if (!list || !byProject) return { ...page, sharing, setSharing, ready: false as const, list, byProject, now, month, year, patternOf };
  const y = yearStats(list, byProject, year, now, (ref) => lookHex(fabricById(ref, own)?.look ?? null));
  const years = y.years.length ? y.years : [Number(now.slice(0, 4))];
  // a project keeps its colour across years: the series in the order projects were made
  const order = [...list].sort((a, b) => a.created - b.created);
  return {
    ...page, sharing, setSharing, ready: true as const, list, byProject, now, month, year, patternOf, y, years,
    at: year === null ? -1 : years.indexOf(year),
    order,
    used: order.filter((p) => y.months.some((m) => m.byProject.get(p.id))),
    active: list.filter((p) => p.status === "active"),
  };
}

/** A month of My stats: its numbers, and the months around it (none after this one, none before the first year). */
export function useStatsMonth(month: string, list: Project[], byProject: Parameters<typeof monthStats>[1], years: number[]) {
  const { lib, patterns } = useProjectsPage();
  const [sharing, setSharing] = useState(false);
  const now = today();
  const first = years.length ? `${Math.min(...years)}-01` : now.slice(0, 7);
  return {
    lib, patterns, sharing, setSharing, now,
    m: monthStats(list, byProject, month, now),
    prev: month > first ? shiftMonth(month, -1) : null,
    next: month < now.slice(0, 7) ? shiftMonth(month, 1) : null,
    patternOf: (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined),
  };
}
