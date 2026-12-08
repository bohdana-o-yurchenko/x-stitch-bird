import type { StashItem } from "@/core/stash/stash";
import { isEmpty } from "@/core/stash/stash";
import { account, accountItems } from "@/persistence";

/*
 * My stash in this page (SPEC §15.70): read once per account, shared by the Floss, Beads, Fabrics and Projects pages.
 * A change shows at once and is saved a moment later — taps on + in a row are one save, in order. An entry with
 * nothing left is removed.
 */

const api = accountItems("stash");
const SAVE_AFTER = 400;

type Listener = () => void;

export interface StashState {
  /** By id; null while it's read (or signed out). */
  items: ReadonlyMap<string, StashItem> | null;
  /** The account couldn't be reached, or a change couldn't be saved. */
  failed: boolean;
}

let state: StashState = { items: null, failed: false };
let user: string | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<Listener>();
const emit = (next: Partial<StashState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

/** One save at a time, in the order the changes were made: two in a row never overtake each other. */
let saving: Promise<unknown> = Promise.resolve();
function queued<T>(save: () => Promise<T>): Promise<T> {
  const done = saving.then(save);
  saving = done.catch(() => {});
  return done;
}

async function flush(id: string) {
  timers.delete(id);
  const ok = await queued(() => {
    const item = state.items?.get(id);
    return item && !isEmpty(item) ? api.save(item) : api.remove(id);
  });
  if (!ok) emit({ failed: true });
}

export const stashStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): StashState => state,
  /** Reads the account's stash once (again for another account); signed out (null), forgets it. */
  /** Reads again after it couldn't be read (Try again). */
  reload() {
    if (!state.failed || !user) return;
    const who = user;
    user = null;
    stashStore.load(who);
  },
  load(next: string | null) {
    if (next === user) return;
    user = next;
    emit({ items: null, failed: false });
    if (!next) return;
    // the session says who is signed in: storage may not have been told yet by the page
    account.signedIn = true;
    void api.list().then((list) => {
      if (user !== next) return;
      emit(list ? { items: new Map(list.map((i) => [i.id, i])) } : { failed: true });
    });
  },
  /** Puts an entry (new or changed): shown now, saved shortly. Nothing left in it: removed. */
  put(item: StashItem) {
    if (!state.items) return;
    const items = new Map(state.items);
    if (isEmpty(item)) items.delete(item.id);
    else items.set(item.id, item);
    emit({ items });
    clearTimeout(timers.get(item.id));
    timers.set(item.id, setTimeout(() => void flush(item.id), SAVE_AFTER));
  },
  remove(id: string) {
    if (!state.items?.has(id)) return;
    const items = new Map(state.items);
    items.delete(id);
    emit({ items });
    clearTimeout(timers.get(id));
    timers.set(id, setTimeout(() => void flush(id), 0));
  },
  /**
   * Many at once, saved together (an order, a finished project's materials): all or none. Shown at once; not saved, what
   * wasn't changed again since goes back as it was.
   */
  async change(put: StashItem[], remove: string[]): Promise<boolean> {
    if (!state.items) return false;
    const keep = put.filter((i) => !isEmpty(i)), drop = [...remove, ...put.filter(isEmpty).map((i) => i.id)];
    const before = state.items, mine = user, items = new Map(before);
    for (const id of drop) items.delete(id);
    for (const i of keep) items.set(i.id, i);
    emit({ items });
    if (await queued(() => api.change(keep, drop))) return true;
    if (user !== mine || !state.items) return false;
    const back = new Map(state.items);
    for (const id of [...drop, ...keep.map((i) => i.id)]) {
      if (back.get(id) !== items.get(id)) continue;
      const was = before.get(id);
      if (was) back.set(id, was);
      else back.delete(id);
    }
    emit({ items: back });
    return false;
  },
};

/** Entries for one colour or fabric (a fabric can have several pieces; Preciosa a size each). */
export const stashOf = (items: ReadonlyMap<string, StashItem> | null, ref: string): StashItem[] => (items ? [...items.values()].filter((i) => i.ref === ref) : []);
