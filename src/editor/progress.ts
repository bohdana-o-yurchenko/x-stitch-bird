import { progressId, type ProgressEntry } from "@/core/projects/progress";
import type { Undo } from "./orders";
import { recordStore } from "./sync/recordStore";

/*
 * Projects' progress (SPEC §15.74), on the records engine (B68 step B): every day logged, kept on this device and
 * synced behind, by project. Logging, editing and deleting a day each touch only that day's record, and give back
 * their Undo.
 */

const store = recordStore<ProgressEntry>("progress");

export interface ProgressState {
  /** Entries by project id; null until this device has them (or signed out). */
  byProject: ReadonlyMap<string, readonly ProgressEntry[]> | null;
  failed: boolean;
  locked?: boolean;
}

const grouped = new WeakMap<ReadonlyMap<string, ProgressEntry>, Map<string, ProgressEntry[]>>();
const group = (items: ReadonlyMap<string, ProgressEntry>) => {
  let m = grouped.get(items);
  if (m) return m;
  m = new Map<string, ProgressEntry[]>();
  for (const e of items.values()) m.set(e.project, [...(m.get(e.project) ?? []), e]);
  for (const [k, v] of m) m.set(k, v.sort((a, b) => a.day.localeCompare(b.day)));
  grouped.set(items, m);
  return m;
};
let state: ProgressState = { byProject: null, failed: false };
const view = (): ProgressState => {
  const s = store.get(), byProject = s.items ? group(s.items) : null;
  if (byProject !== state.byProject || s.failed !== state.failed || s.locked !== state.locked) state = { byProject, failed: s.failed, ...(s.locked ? { locked: true } : {}) };
  return state;
};
const all = () => [...(store.get().items?.values() ?? [])];
const put = (list: ProgressEntry[], remove: string[]) => store.change(list, remove);

export const progressStore = {
  subscribe: store.subscribe,
  get: view,
  load: store.load,
  reload: store.reload,
};

/** A day's entry put (new, or the day changed); null when this device couldn't keep it. Moving a day replaces that day's. */
export async function putProgress(entry: Omit<ProgressEntry, "id">, was?: ProgressEntry): Promise<Undo | null> {
  if (!store.get().items) return null;
  const next: ProgressEntry = { ...entry, id: progressId(entry.project, entry.day) };
  const replaced = all().find((e) => e.id === next.id);
  const remove = was && was.id !== next.id ? [was.id] : [];
  if (!(await put([next], remove))) return null;
  return () => {
    const back = [...(replaced ? [replaced] : []), ...(was && remove.length ? [was] : [])];
    return put(back, replaced ? [] : [next.id]);
  };
}

/**
 * A project's progress replaced entirely by another app's (SPEC §15.81): its days, one entry each, the ones it had
 * gone. Gives back its Undo (the days as they were); null when this device couldn't keep it.
 */
export async function replaceProgress(project: string, days: readonly { day: string; stitches: number }[]): Promise<Undo | null> {
  if (!store.get().items) return null;
  const old = all().filter((e) => e.project === project);
  const next: ProgressEntry[] = days.map((d) => ({ id: progressId(project, d.day), project, day: d.day, stitches: d.stitches }));
  const ids = new Set(next.map((e) => e.id));
  if (!(await put(next, old.map((e) => e.id).filter((id) => !ids.has(id))))) return null;
  return () => {
    const was = new Set(old.map((e) => e.id));
    return put(old, next.map((e) => e.id).filter((id) => !was.has(id)));
  };
}

/** Days added at once (SPEC §15.91): the ones not logged yet; Undo takes them out again. */
export async function addProgressDays(project: string, days: readonly { day: string; stitches: number }[]): Promise<Undo | null> {
  if (!store.get().items || !days.length) return null;
  const have = new Set(all().filter((e) => e.project === project).map((e) => e.id));
  const next: ProgressEntry[] = days.map((d) => ({ id: progressId(project, d.day), project, day: d.day, stitches: d.stitches })).filter((e) => !have.has(e.id));
  if (!next.length) return null;
  if (!(await put(next, []))) return null;
  return () => put([], next.map((e) => e.id));
}

export async function deleteProgress(entry: ProgressEntry): Promise<Undo | null> {
  if (!store.get().items) return null;
  if (!(await put([], [entry.id]))) return null;
  return () => put([entry], []);
}

/** A project deleted: its days went with it (projectsStore.remove removes them too). */
export function forgetProgress(project: string) {
  void project;
}
