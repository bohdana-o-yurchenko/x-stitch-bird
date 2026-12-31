import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import type { Project, Status } from "@/core/projects/projects";

export type View = "gallery" | "list";
export type GroupBy = "status" | "maker" | "readiness";

/**
 * Projects by how ready they are (B55): all gathered, missing the fewest first (the queue's order among equals),
 * materials not known yet (its pattern not read, nothing listed), finished. Empty groups are left out by the caller.
 */
export function readiness(list: readonly Project[], plans: ReadonlyMap<string, ProjectPlan>): { key: string; status?: Status; items: Project[] }[] {
  const open = list.filter((p) => p.status !== "done");
  const known = (p: Project) => !!plans.get(p.id)?.project.needs;
  const missing = open.filter((p) => known(p) && lacksOf(plans.get(p.id)) > 0);
  return [
    { key: "all", items: open.filter((p) => known(p) && !lacksOf(plans.get(p.id))) },
    // a stable sort: among equals, the order they came in (the queue's)
    { key: "missing", items: missing.sort((a, b) => lacksOf(plans.get(a.id)) - lacksOf(plans.get(b.id))) },
    { key: "unknown", items: open.filter((p) => !known(p)) },
    { key: "done", status: "done", items: list.filter((p) => p.status === "done") },
  ];
}

/** A group of the projects by readiness or by manufacturer. */
export interface ProjectSet {
  key: string;
  status?: Status;
  /** A manufacturer's name; "": none is known. */
  maker?: string;
  items: Project[];
}

/** Projects by their manufacturer, a group each (A–Z; none known last). */
export function byMaker(list: readonly Project[]): ProjectSet[] {
  const of = (p: Project) => p.maker?.trim() ?? "";
  return [...new Set(list.map(of))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b))).map((maker) => ({ key: `m:${maker}`, maker, items: list.filter((p) => of(p) === maker) }));
}

/**
 * What the side panel leaves of the projects: those of one group (`only`: its key) and of one `status`, both together. Each
 * is counted within the other. A group that is no more: every one.
 */
export function narrow(sets: readonly ProjectSet[], only: string | null, status: Status | null) {
  const chosen = sets.find((g) => g.key === only) ?? null;
  const inStatus = (g: ProjectSet) => (status ? g.items.filter((p) => p.status === status) : g.items);
  const inGroup = chosen ? chosen.items : sets.flatMap((g) => g.items);
  return {
    chosen,
    /** How many each group has in the status, and all of them. */
    counts: new Map(sets.map((g) => [g.key, inStatus(g).length])),
    total: sets.reduce((n, g) => n + inStatus(g).length, 0),
    /** How many of the chosen group have a status. */
    ofStatus: (st: Status) => inGroup.filter((p) => p.status === st).length,
    ids: new Set((chosen ? [chosen] : sets).flatMap(inStatus).map((p) => p.id)) as ReadonlySet<string>,
  };
}
