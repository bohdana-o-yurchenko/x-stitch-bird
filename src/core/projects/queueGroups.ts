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
