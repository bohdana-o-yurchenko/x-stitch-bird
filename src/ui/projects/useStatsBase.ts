"use client";

import { useEffect, useMemo, useState } from "react";
import { lookHex, type Fabric } from "@/core/fabrics/fabrics";
import { today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import { useProgress } from "./useProgress";
import { useProjectsPage } from "./useProjectsPage";

/**
 * What My stats are worked out from: the projects, their logged days (null until both are here), today, and the period the
 * address asks for ("2026-12", not one to come; "2025"; "all"; else this year).
 */
export function useStatsBase(param: string | null) {
  const { lib, allowed, projects, patterns } = useProjectsPage();
  const { byProject } = useProgress();
  // one's own fabrics, for the colours of those used
  const [own, setOwn] = useState<Fabric[]>(() => ownFabrics.peek() ?? []);
  useEffect(() => void ownFabrics.list().then((l) => l && setOwn(l)), []);
  const items = projects.items;
  const list = useMemo(() => (items ? [...items.values()] : null), [items]);
  const fabricHex = useMemo(() => (ref: string) => lookHex(fabricById(ref, own)?.look ?? null), [own]);
  const now = today();
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) && param <= now.slice(0, 7) ? param : null;
  // null: all time
  const year = month ? Number(month.slice(0, 4)) : param === "all" ? null : Number(param) || Number(now.slice(0, 4));
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  return { lib, allowed, patterns, failed: projects.failed, list, byProject, fabricHex, now, month, year, patternOf };
}
