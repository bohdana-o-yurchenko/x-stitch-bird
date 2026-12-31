"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { QUEUE_ORDER, type Project, type Status } from "@/core/projects/projects";
import { byMaker, narrow, readiness, type GroupBy, type ProjectSet } from "@/core/projects/queueGroups";
import type { QuickFilter } from "../common/QuickFilters";
import { listScroller } from "../hooks/listScroll";
import type { TreeNode } from "../kit";

/**
 * What the left panel narrows the projects to, in every order but by status (SPEC §15.77): one status, and one manufacturer or
 * readiness, both together. `all`: every project, counted whatever is searched; `list`: what is found, narrowed in `shown`.
 * Another order keeps the status and drops the other; back to "by status" nothing is narrowed, and the list goes to that status (`first`).
 */
export function useProjectFilters({ all, list, plans, by, setBy, ready }: { all: readonly Project[]; list: Project[] | null; plans: ReadonlyMap<string, ProjectPlan>; by: GroupBy; setBy: (by: GroupBy) => void; ready: boolean }) {
  const t = useTranslations("projectsPage");
  const [status, setStatus] = useState<Status | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const [first, setFirst] = useState<Status | null>(null);
  const on = by !== "status", makers = by === "maker";
  const sets: ProjectSet[] = !on ? [] : makers ? byMaker(all) : readiness(all, plans).filter((g) => g.items.length);
  const f = narrow(sets, only, status);
  const nameOf = (g: ProjectSet) => (makers ? g.maker || t("noMaker") : t(`ready_${g.key}`));
  const every = t(makers ? "allMakers" : "all");
  const top = () => listScroller()?.scrollTo({ top: 0, behavior: "instant" });
  const choose = (key: string | null) => {
    setOnly(key);
    top();
  };
  const change = (to: GroupBy) => {
    if (to === by) return;
    setFirst(to === "status" ? status : null);
    if (to === "status") setStatus(null);
    choose(null);
    setBy(to);
  };
  const title = f.chosen && nameOf(f.chosen);
  const statuses: QuickFilter[] = QUEUE_ORDER.map((st) => ({
    id: `status-${st}`, label: t(`status_${st}`), on: status === st, count: ready ? f.ofStatus(st) : "…",
    set: (to) => {
      setStatus(to ? st : null);
      top();
    },
  }));
  const nodes: TreeNode[] = [
    { key: "\u0000all", label: every, count: ready ? f.total : undefined, current: !f.chosen, onSelect: () => choose(null) },
    ...(ready ? sets : []).map((g) => ({ key: g.key, label: nameOf(g), count: f.counts.get(g.key), current: g === f.chosen, onSelect: () => choose(g.key) })),
  ];
  return {
    on, first, change, title, status: on ? status : null, statuses, nodes,
    treeLabel: t(makers ? "makers" : "readiness"),
    /** What is chosen, for the button the panel is behind in a narrow window. */
    chosen: [title ?? every, status && t(`status_${status}`)].filter(Boolean).join(", "),
    shown: on && list ? list.filter((p) => f.ids.has(p.id)) : list,
    clear: () => {
      setStatus(null);
      choose(null);
    },
  };
}
