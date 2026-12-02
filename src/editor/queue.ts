import { inFocus, MAX_FOCUS, type Project, type Status } from "@/core/projects/projects";
import { projectOrder, rankBetween, rankOf } from "@/core/projects/plan";
import type { Undo } from "./orders";
import { projectsStore, snapshot, withStatus } from "./projects";

/*
 * The queue (SPEC §15.73, §15.77): a project's status and its place among the others of that status, each change
 * undoable. Who gets the stash first is the statuses' order; inside one, as arranged. A project that changes status
 * goes to the end of its new one.
 */

const all = (): Project[] => [...(projectsStore.get().items?.values() ?? [])].sort(projectOrder);

/** A rank after everyone of `status` (but `id`). */
const endOf = (status: Status, id: string) => {
  const ranks = all().filter((q) => q.status === status && q.id !== id).map(rankOf);
  return rankBetween(ranks.length ? Math.max(...ranks) : undefined, undefined);
};

/** The status changed, the project at the end of its new one (Finished goes through the Finish dialog, not here). */
export async function changeStatus(id: string, status: Status): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || status === "done" || status === p.status) return null;
  const undo = snapshot({ projects: [id] });
  const ok = await projectsStore.update(id, (q) => ({ ...withStatus(q, status), rank: endOf(status, id) }));
  return ok ? undo : null;
}

/** Moved to just before `before` among its status (none: to the end) — a rank between its new neighbours. */
export async function moveProject(id: string, before: string | null): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || p.status === "done" || before === id) return null;
  const members = all().filter((q) => q.id !== id && q.status === p.status);
  // before one that isn't of its status (or gone): at the end
  const found = before ? members.findIndex((q) => q.id === before) : -1;
  const at = found < 0 ? members.length : found;
  const rank = rankBetween(at > 0 ? rankOf(members[at - 1]!) : undefined, at < members.length ? rankOf(members[at]!) : undefined);
  const undo = snapshot({ projects: [id] });
  const ok = await projectsStore.update(id, { rank });
  return ok ? undo : null;
}

/** One place up or down among its status. */
export async function nudge(id: string, by: -1 | 1): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || p.status === "done") return null;
  const group = all().filter((q) => q.status === p.status);
  const i = group.findIndex((q) => q.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= group.length) return null;
  const [lo, hi] = by < 0 ? [group[j - 1], group[j]] : [group[j], group[j + 1]];
  const undo = snapshot({ projects: [id] });
  const ok = await projectsStore.update(id, { rank: rankBetween(lo ? rankOf(lo) : undefined, hi ? rankOf(hi) : undefined) });
  return ok ? undo : null;
}

/** The projects in focus now (★ and being stitched). */
export const focused = (): Project[] => all().filter(inFocus);

/**
 * ★ on or off (SPEC §15.77): only a project being stitched; with `MAX_FOCUS` in focus already, `replace` says which
 * one leaves (without it nothing changes: `"full"`).
 */
export async function setFocus(id: string, on: boolean, replace?: string): Promise<Undo | "full" | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p || (on && p.status !== "active")) return null;
  const others = focused().filter((q) => q.id !== id);
  if (on && others.length >= MAX_FOCUS && !others.some((q) => q.id === replace)) return "full";
  const undo = snapshot({ projects: on && replace ? [id, replace] : [id] });
  const ok = await projectsStore.update(id, (q) => ({ ...q, starred: on || undefined }));
  if (ok && on && replace && others.length >= MAX_FOCUS) await projectsStore.update(replace, (q) => ({ ...q, starred: undefined }));
  return ok ? undo : null;
}
