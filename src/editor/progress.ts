import { progressId, type ProgressEntry } from "@/core/projects/progress";
import { MAX_CHANGES } from "@/core/items/items";
import { account, accountItems } from "@/persistence";
import type { Undo } from "./orders";

/*
 * Projects' progress (SPEC §15.74): every day logged, read once per account (stats and graphs need them all), by
 * project. Logging, editing and deleting a day each touch only that day's row, and give back their Undo.
 */

const api = accountItems("progress");
type Listener = () => void;

export interface ProgressState {
  /** Entries by project id; null while they're read (or signed out). */
  byProject: ReadonlyMap<string, readonly ProgressEntry[]> | null;
  failed: boolean;
}

let state: ProgressState = { byProject: null, failed: false };
let user: string | null = null;
const listeners = new Set<Listener>();
const emit = (next: Partial<ProgressState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const group = (list: readonly ProgressEntry[]) => {
  const m = new Map<string, ProgressEntry[]>();
  for (const e of list) m.set(e.project, [...(m.get(e.project) ?? []), e]);
  for (const [k, v] of m) m.set(k, v.sort((a, b) => a.day.localeCompare(b.day)));
  return m;
};
const all = () => [...(state.byProject?.values() ?? [])].flat();
const set = (list: ProgressEntry[]) => emit({ byProject: group(list) });

export const progressStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): ProgressState => state,
  load(next: string | null) {
    if (next === user) return;
    user = next;
    emit({ byProject: null, failed: false });
    if (!next) return;
    account.signedIn = true;
    void api.list().then((list) => {
      if (user !== next) return;
      if (list) set(list);
      else emit({ failed: true });
    });
  },
};

/** A day's entry put (new, or the day changed): saved; null when it couldn't be. Moving a day replaces that day's. */
export async function putProgress(entry: Omit<ProgressEntry, "id">, was?: ProgressEntry): Promise<Undo | null> {
  if (!state.byProject) return null;
  const next: ProgressEntry = { ...entry, id: progressId(entry.project, entry.day) };
  const before = all();
  const replaced = before.find((e) => e.id === next.id);
  const remove = was && was.id !== next.id ? [was.id] : [];
  set([...before.filter((e) => e.id !== next.id && !remove.includes(e.id)), next]);
  if (!(await api.change([next], remove))) {
    set(before);
    emit({ failed: true });
    return null;
  }
  return async () => {
    const now = all().filter((e) => e.id !== next.id);
    const back = [...(replaced ? [replaced] : []), ...(was && remove.length ? [was] : [])];
    set([...now, ...back]);
    return api.change(back, replaced ? [] : [next.id]);
  };
}

/** Saves and removes in batches the server takes. */
async function changeAll(put: ProgressEntry[], remove: string[]): Promise<boolean> {
  for (let i = 0; i < Math.max(put.length, remove.length); i += MAX_CHANGES / 2)
    if (!(await api.change(put.slice(i, i + MAX_CHANGES / 2), remove.slice(i, i + MAX_CHANGES / 2)))) return false;
  return true;
}

/**
 * A project's progress replaced entirely by another app's (SPEC §15.81): its days, one entry each, the ones it had
 * gone. Gives back its Undo (the days as they were); null — nothing changed — when it couldn't be saved.
 */
export async function replaceProgress(project: string, days: readonly { day: string; stitches: number }[]): Promise<Undo | null> {
  if (!state.byProject) return null;
  const before = all(), old = before.filter((e) => e.project === project);
  const next: ProgressEntry[] = days.map((d) => ({ id: progressId(project, d.day), project, day: d.day, stitches: d.stitches }));
  const ids = new Set(next.map((e) => e.id));
  set([...before.filter((e) => e.project !== project), ...next]);
  if (!(await changeAll(next, old.map((e) => e.id).filter((id) => !ids.has(id))))) {
    set(before);
    emit({ failed: true });
    return null;
  }
  return async () => {
    const was = new Set(old.map((e) => e.id));
    set([...all().filter((e) => e.project !== project), ...old]);
    return changeAll(old, next.map((e) => e.id).filter((id) => !was.has(id)));
  };
}

/** Days added at once (SPEC §15.91): the ones not logged yet; Undo takes them out again. */
export async function addProgressDays(project: string, days: readonly { day: string; stitches: number }[]): Promise<Undo | null> {
  if (!state.byProject || !days.length) return null;
  const before = all(), have = new Set(before.filter((e) => e.project === project).map((e) => e.id));
  const next: ProgressEntry[] = days.map((d) => ({ id: progressId(project, d.day), project, day: d.day, stitches: d.stitches })).filter((e) => !have.has(e.id));
  if (!next.length) return null;
  set([...before, ...next]);
  if (!(await changeAll(next, []))) {
    set(before);
    emit({ failed: true });
    return null;
  }
  return async () => {
    const ids = new Set(next.map((e) => e.id));
    set(all().filter((e) => !ids.has(e.id)));
    return changeAll([], [...ids]);
  };
}

export async function deleteProgress(entry: ProgressEntry): Promise<Undo | null> {
  if (!state.byProject) return null;
  const before = all();
  set(before.filter((e) => e.id !== entry.id));
  if (!(await api.remove(entry.id))) {
    set(before);
    emit({ failed: true });
    return null;
  }
  return async () => {
    set([...all(), entry]);
    return api.save(entry);
  };
}

/** A project deleted: its days go with it (the server removed them). */
export function forgetProgress(project: string) {
  if (!state.byProject) return;
  set(all().filter((e) => e.project !== project));
}
