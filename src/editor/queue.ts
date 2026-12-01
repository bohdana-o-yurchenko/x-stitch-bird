import { inQueue, type Project, type Status } from "@/core/projects/projects";
import { projectOrder, rankBetween, rankOf } from "@/core/projects/plan";
import type { Undo } from "./orders";
import { projectsStore, snapshot, withStatus } from "./projects";

/*
 * The queue (SPEC §15.73): a project's status and its place, each change undoable. A project planned (from a wish)
 * goes to the end of the queue; one being stitched is always first anyway.
 */

const all = (): Project[] => [...(projectsStore.get().items?.values() ?? [])].sort(projectOrder);

/** The status changed (Finished goes through the Finish dialog, not here). */
export async function changeStatus(id: string, status: Status): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || status === "done") return null;
  const undo = snapshot({ projects: [id] });
  const joins = inQueue(status) && !inQueue(p.status);
  const last = all().filter((q) => inQueue(q.status) && q.id !== id).map(rankOf);
  const ok = await projectsStore.update(id, (q) => ({ ...withStatus(q, status), ...(joins ? { rank: rankBetween(last.length ? Math.max(...last) : undefined, undefined) } : {}) }));
  return ok ? undo : null;
}

/** The queue's groups: stitching (always first), next (planned and paused, as arranged), wished-for, finished. */
export type Group = "active" | "next" | "wish" | "done";
export const groupOf = (s: Status): Group => (s === "active" ? "active" : s === "planned" || s === "paused" ? "next" : s);

/**
 * Moved to just before `before` in `group` (none: to its end) — a rank between its new neighbours; from another
 * group it takes that group's status (into the next ones: planned; out of the queue: wished-for).
 */
export async function moveProject(id: string, group: Exclude<Group, "done">, before: string | null): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || p.status === "done") return null;
  const members = all().filter((q) => q.id !== id && groupOf(q.status) === group);
  const at = before ? Math.max(0, members.findIndex((q) => q.id === before)) : members.length;
  const rank = rankBetween(at > 0 ? rankOf(members[at - 1]!) : undefined, at < members.length ? rankOf(members[at]!) : undefined);
  const status: Status = groupOf(p.status) === group ? p.status : group === "next" ? "planned" : group;
  const undo = snapshot({ projects: [id] });
  const ok = await projectsStore.update(id, (q) => ({ ...(q.status === status ? q : withStatus(q, status)), rank }));
  return ok ? undo : null;
}

/** One place up or down within its group. */
export async function nudge(id: string, by: -1 | 1): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || !inQueue(p.status)) return null;
  const group = all().filter((q) => groupOf(q.status) === groupOf(p.status));
  const i = group.findIndex((q) => q.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= group.length) return null;
  const [lo, hi] = by < 0 ? [group[j - 1], group[j]] : [group[j], group[j + 1]];
  const undo = snapshot({ projects: [id] });
  const ok = await projectsStore.update(id, { rank: rankBetween(lo ? rankOf(lo) : undefined, hi ? rankOf(hi) : undefined) });
  return ok ? undo : null;
}
