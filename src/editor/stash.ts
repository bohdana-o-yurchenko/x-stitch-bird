import type { StashItem } from "@/core/stash/stash";
import { accountSync } from "./sync/account";
import { recordStore, type RecordState } from "./sync/recordStore";

/*
 * My stash (SPEC §15.70), on the records engine (B68 step B, the first kind): kept on this device and synced behind —
 * a change is written here at once (shown at once, never lost when the tab closes), the outbox sends it, a newer copy
 * from another device is merged by redoing the change (§7.3). Shared by the Floss, Beads, Fabrics and Projects pages.
 * The steps are named changes (relative: two devices each taking a skein take two); a value typed whole, an undo, a
 * new piece are put whole (`stash.put`, the last one wins) — never a patch.
 */

export type StashState = RecordState<StashItem>;

const store = recordStore<StashItem>("stash");

const failures = new Set<() => void>();
/** Told when this device couldn't keep a change (its storage full — §13.1 E1): it's said, never silent. */
export function onStashNotSaved(f: () => void): () => void {
  failures.add(f);
  return () => failures.delete(f);
}
const said = (p: Promise<boolean>) => p.then((ok) => {
  if (!ok) failures.forEach((f) => f());
  return ok;
});

export const stashStore = {
  subscribe: store.subscribe,
  get: store.get,
  /** The account signed in now (null: none). */
  load(user: string | null) {
    void accountSync.use(user);
    store.load(user);
  },
  reload: store.reload,
  /** A named change of one entry (a step, an order, a note — core/changes/stash.ts): shown now, synced behind. */
  apply: (change: string, id: string, args: unknown[]) => said(store.applyMany([{ id, change, args }])),
  /** An entry put whole (typed in, a new piece, put back by Undo); nothing left in it: removed. */
  put: (item: StashItem) => said(store.put(item)),
  remove: (id: string) => said(store.remove(id)),
  /**
   * Many at once (an order, a finished project's materials, Undo): written here together, in one go. False only when
   * this device couldn't store them — said by whoever asked.
   */
  change: store.change,
  /** Several named changes at once. */
  applyMany: (changes: { id: string; change: string; args: unknown[] }[]) => store.applyMany(changes),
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
