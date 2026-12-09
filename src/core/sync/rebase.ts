import { changeOf } from "../changes/registry";
import type { ItemKindId } from "../items/items";

/*
 * The device's side of merging (B68 §7.3, §7.9): an outbox entry remembers the change — "take 1 skein of 310", not
 * "310 has 4 skeins" — and `rebase` redoes the pending ones, in order, on the server's copy. The only merge there is.
 */

export type Item = { id: string } & Record<string, unknown>;

/** A change made here and not confirmed by the account yet. */
export interface Entry {
  /** Its place in the outbox (the local database's own number). */
  key?: number;
  kind: ItemKindId;
  id: string;
  change: string;
  args: unknown[];
  /** The item's rev it was made over (updated when a newer copy comes). */
  baseRev: number;
  /** The fields it writes, as they were before it (null: there was no item) — to tell "they changed it too" (§7.7). */
  base: Record<string, unknown> | null;
  changeId: string;
  /** When it was made (ms). */
  at: number;
}

export interface Rebased {
  /** What the person sees now: the item (null: none — removed, or never made). */
  view: Item | null;
  /** Entries that had nothing to do on this copy (the item gone): dropped — the person is told when it matters. */
  dropped: Entry[];
  /** Entries a rule clamped (B5). */
  clamped: Entry[];
  /** Entries whose change threw (a bug, a broken item): set aside, the rest go on (§13.1 E5). */
  broken: Entry[];
}

/** The pending entries redone, in order, on `server` (null: there's no item, or it was deleted). */
export function rebase(server: Item | null, entries: readonly Entry[]): Rebased {
  let view = server;
  const dropped: Entry[] = [], clamped: Entry[] = [], broken: Entry[] = [];
  for (const e of entries) {
    const def = changeOf(e.change);
    let out: ReturnType<NonNullable<typeof def>["run"]>;
    try {
      out = def ? def.run(view, ...e.args) : "nothing";
    } catch {
      broken.push(e);
      continue;
    }
    if (out === "nothing") {
      dropped.push(e);
      continue;
    }
    if (out.clamped) clamped.push(e);
    view = out.item as Item | null;
  }
  return { view, dropped, clamped, broken };
}

/** The fields a change writes, as `item` has them (null: there's none) — kept with the entry as its `base`. */
export function baseOf(change: string, item: Item | null, args: unknown[] = []): Record<string, unknown> | null {
  const def = changeOf(change);
  if (!item || !def) return null;
  if (def.fieldsOf) return Object.fromEntries(def.fieldsOf(...args).map((f) => [f, item[f]]));
  if (def.writes["*"]) return { ...item };
  return Object.fromEntries(Object.keys(def.writes).map((f) => [f, item[f]]));
}

/** A new change's id: random, made with the entry (§7.8). */
export const newChangeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
