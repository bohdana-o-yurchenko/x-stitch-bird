import type { StashItem } from "@/core/stash/stash";
import { isEmpty } from "@/core/stash/stash";
import { account, accountItems } from "@/persistence";

/*
 * My stash in this page (SPEC §15.70): read once per account, shared by the Floss, Beads, Fabrics and Projects pages.
 * A change shows at once and is saved a moment later — taps on + in a row are one save, in order. An entry with
 * nothing left is removed.
 *
 * A save that fails is never dropped (B68 step 0c): the entry stays pending and its **whole current state** is sent
 * again — after 1 s, 2 s, 4 s … up to a minute, and at once when the browser is back online or the tab is shown again.
 * After 3 failures in a row the page says "Not saved" once (`notSaved`), and it keeps trying. Closing the page sends
 * what's pending with `keepalive`. (Named changes, which must not be applied twice, wait for the change token — §7.8.)
 */

const api = accountItems("stash");
const SAVE_AFTER = 400;
/** Failures in a row before the page is told. */
export const TELL_AFTER = 3;
const RETRY_MAX = 60_000;

type Listener = () => void;

export interface StashState {
  /** By id; null while it's read (or signed out). */
  items: ReadonlyMap<string, StashItem> | null;
  /** The account couldn't be reached to read it (Try again). */
  failed: boolean;
  /** Changes haven't reached the account after several tries: they're kept and tried again (said once, as a toast). */
  notSaved?: boolean;
}

let state: StashState = { items: null, failed: false };
let user: string | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** Entries changed here and not confirmed by the account yet: sent again until they are. */
const pending = new Set<string>();
let failures = 0;
let retry: ReturnType<typeof setTimeout> | null = null;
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

/** The entry as it is now: saved whole, or removed when nothing's left. */
const sendOne = (id: string) => {
  const item = state.items?.get(id);
  return item && !isEmpty(item) ? api.save(item) : api.remove(id);
};

async function flush(id: string) {
  timers.delete(id);
  const mine = user;
  const ok = await queued(() => sendOne(id));
  if (user !== mine) return;
  // changed again meanwhile: its own timer sends the newer state
  if (ok) {
    if (!timers.has(id)) pending.delete(id);
    failures = 0;
    if (state.notSaved && !pending.size) emit({ notSaved: false });
    return;
  }
  failed();
}

function failed() {
  if (retry) return; // another entry of this round failed already: one round, one failure
  failures++;
  if (failures >= TELL_AFTER && !state.notSaved) emit({ notSaved: true });
  if (retry) clearTimeout(retry);
  const wait = Math.min(RETRY_MAX, 1000 * 2 ** Math.min(failures - 1, 10));
  retry = setTimeout(retryNow, wait * (0.8 + Math.random() * 0.4));
}

/** Sends every pending entry again (its current state), one at a time. */
function retryNow() {
  if (retry) clearTimeout(retry);
  retry = null;
  for (const id of pending) if (!timers.has(id)) timers.set(id, setTimeout(() => void flush(id), 0));
}

/** Closing the page: what's pending goes out in one request that outlives it. */
function sendPending() {
  if (!pending.size || !state.items) return;
  const put: StashItem[] = [], remove: string[] = [];
  for (const id of pending) {
    const item = state.items.get(id);
    if (item && !isEmpty(item)) put.push(item);
    else remove.push(id);
  }
  void api.change(put, remove, { keepalive: true });
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => pending.size && retryNow());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && pending.size && retryNow());
  window.addEventListener("pagehide", sendPending);
}

function forgetPending() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  pending.clear();
  failures = 0;
  if (retry) clearTimeout(retry);
  retry = null;
}

export const stashStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): StashState => state,
  /** Entries not confirmed by the account yet. */
  pendingCount: () => pending.size,
  /** Sends what's pending now (Try again, tests). */
  retryNow,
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
    forgetPending();
    emit({ items: null, failed: false, notSaved: false });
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
    pending.add(item.id);
    timers.set(item.id, setTimeout(() => void flush(item.id), SAVE_AFTER));
  },
  remove(id: string) {
    if (!state.items?.has(id)) return;
    const items = new Map(state.items);
    items.delete(id);
    emit({ items });
    clearTimeout(timers.get(id));
    pending.add(id);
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
