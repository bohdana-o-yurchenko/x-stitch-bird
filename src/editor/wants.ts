import type { Want } from "@/core/stash/wants";
import { account, accountItems } from "@/persistence";

/*
 * The shopping list by hand (BACKLOG B61) in this page: read once per account, shown at once when changed, saved in
 * the order the changes were made. As the stash's store (`stash.ts`), smaller.
 */

const api = accountItems("want");

export interface WantsState {
  /** By id; null while it's read (or signed out). */
  items: ReadonlyMap<string, Want> | null;
  failed: boolean;
}

let state: WantsState = { items: null, failed: false };
let user: string | null = null;
const listeners = new Set<() => void>();
const emit = (next: Partial<WantsState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

let saving: Promise<unknown> = Promise.resolve();
function queued<T>(save: () => Promise<T>): Promise<T> {
  const done = saving.then(save);
  saving = done.catch(() => {});
  return done;
}

export const wantsStore = {
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): WantsState => state,
  /** Reads again after it couldn't be read (Try again). */
  reload() {
    if (!state.failed || !user) return;
    const who = user;
    user = null;
    wantsStore.load(who);
  },
  load(next: string | null) {
    if (next === user) return;
    user = next;
    emit({ items: null, failed: false });
    if (!next) return;
    account.signedIn = true;
    void api.list().then((list) => {
      if (user !== next) return;
      emit(list ? { items: new Map(list.map((i) => [i.id, i])) } : { failed: true });
    });
  },
  /** Puts and removes entries together: shown at once, saved all or none (not saved: back as they were). */
  async change(put: Want[], remove: string[]): Promise<boolean> {
    if (!state.items) return false;
    const before = state.items, items = new Map(before);
    for (const id of remove) items.delete(id);
    for (const w of put) items.set(w.id, w);
    emit({ items });
    if (await queued(() => api.change(put, remove))) return true;
    const back = new Map(state.items);
    for (const id of [...remove, ...put.map((w) => w.id)]) {
      if (back.get(id) !== items.get(id)) continue;
      const was = before.get(id);
      if (was) back.set(id, was);
      else back.delete(id);
    }
    emit({ items: back, failed: true });
    return false;
  },
};
