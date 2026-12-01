import { progressId, type ProgressEntry } from "@/core/projects/progress";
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
