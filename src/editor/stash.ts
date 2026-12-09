import type { StashItem } from "@/core/stash/stash";
import { accountSync } from "./sync/account";

/*
 * My stash (SPEC §15.70), on the records engine (B68 step B, the first kind): kept on this device and synced behind —
 * a change is written here at once (shown at once, never lost when the tab closes), the outbox sends it, a newer copy
 * from another device is merged by redoing the change (§7.3). Shared by the Floss, Beads, Fabrics and Projects pages.
 * The steps are named changes (relative: two devices each taking a skein take two); a value typed whole, an undo, a
 * new piece are put whole (`stash.put`, the last one wins).
 */

export interface StashState {
  /** By id; null until this device has the account's stash (signed out: null). */
  items: ReadonlyMap<string, StashItem> | null;
  /** This device has no copy yet and couldn't read the account's (Try again). */
  failed: boolean;
  /** Changes can't be made now: offline in a browser tab (§14) — the controls stay, disabled. */
  locked?: boolean;
}

const NONE: StashState = { items: null, failed: false };
let state: StashState = NONE;
const listeners = new Set<() => void>();
let unhook: (() => void) | null = null;

function recompute() {
  const { engine, installed } = accountSync.get();
  if (!engine) return set(NONE);
  const s = engine.status();
  const locked = !installed && s.state === "offline";
  set({ items: engine.hasKind("stash") ? (engine.items("stash") as unknown as Map<string, StashItem>) : null, failed: s.firstPullFailed, ...(locked ? { locked } : {}) });
}
function set(next: StashState) {
  if (next.items === state.items && next.failed === state.failed && next.locked === state.locked) return;
  state = next;
  listeners.forEach((l) => l());
}
function hook() {
  unhook?.();
  const engine = accountSync.get().engine;
  const offs = [accountSync.subscribe(() => (engine !== accountSync.get().engine ? hook() : recompute()))];
  if (engine) offs.push(engine.subscribe((kinds) => kinds.has("stash") && recompute()), engine.onStatus(recompute));
  unhook = () => offs.forEach((o) => o());
  recompute();
}

const engine = () => {
  const e = accountSync.get().engine;
  if (!e) throw new Error("Not signed in");
  return e;
};
const ok = (p: Promise<unknown>) => p.then(() => true, () => false);

export const stashStore = {
  subscribe(l: () => void): () => void {
    if (!listeners.size) hook();
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): StashState => state,
  /** The account signed in now (null: none). */
  load(user: string | null) {
    void accountSync.use(user);
    if (!unhook) hook();
  },
  /** Try again: sync now. */
  reload() {
    accountSync.get().engine?.wake();
  },
  /** A named change of one entry (a step, an order, a note — core/changes/stash.ts): shown now, synced behind. */
  apply: (change: string, id: string, args: unknown[]) => engine().apply("stash", id, change, args),
  /** An entry put whole (typed in, a new piece, put back by Undo); nothing left in it: removed. */
  put: (item: StashItem) => void ok(engine().apply("stash", item.id, "stash.put", [item])),
  remove: (id: string) => void ok(engine().apply("stash", id, "stash.remove", [])),
  /**
   * Many at once (an order, a finished project's materials, Undo): written here together, in one go. False only when
   * this device couldn't store them (its storage full — §13.1 E1).
   */
  change: (put: StashItem[], remove: string[]) => ok(engine().applyMany([
    ...put.map((item) => ({ kind: "stash" as const, id: item.id, change: "stash.put", args: [item] as unknown[] })),
    ...remove.map((id) => ({ kind: "stash" as const, id, change: "stash.remove", args: [] as unknown[] })),
  ])),
  /** Several named changes at once. */
  applyMany: (changes: { id: string; change: string; args: unknown[] }[]) => ok(engine().applyMany(changes.map((c) => ({ kind: "stash" as const, ...c })))),
};

/** The stash by colour or fabric, worked out once per stash (a list asks it for every row). */
const byRef = new WeakMap<ReadonlyMap<string, StashItem>, Map<string, StashItem[]>>();

/** Entries for one colour or fabric (a fabric can have several pieces; Preciosa a size each). */
export function stashOf(items: ReadonlyMap<string, StashItem> | null, ref: string): StashItem[] {
  if (!items) return [];
  let index = byRef.get(items);
  if (!index) {
    index = new Map();
    for (const i of items.values()) index.set(i.ref, [...(index.get(i.ref) ?? []), i]);
    byRef.set(items, index);
  }
  return index.get(ref) ?? [];
}
