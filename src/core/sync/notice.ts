import { changeOf } from "../changes/registry";
import { setFields } from "../changes/change";
import type { ItemKindId } from "../items/items";
import type { Entry, Item, Rebased } from "./rebase";

/*
 * When a newer copy of an item comes (a pull, a 409) while changes made here wait for it, the person is told only when
 * the result differs from what they did here (B68 §7.7, decided 2026-12-09: a clean merge is silent).
 */

export type Notice = { itemKind: ItemKindId } & (
  /** B2: the same field set on both — ours kept, with theirs to take. `at`, `mineAt`: when each side was changed (ms), as far as known. */
  | { kind: "overridden"; id: string; fields: string[]; by: string | null; theirs: Item; at?: number; mineAt?: number }
  /** B3: deleted elsewhere — our change wasn't applied, with "Restore it". */
  | { kind: "deletedElsewhere"; id: string; by: string | null; ours: Item | null; /** A project: its days of progress as this device had them — deleted with it, brought back with it (mobile 1.8). */ days?: Item[] }
  /** B4: deleted here, but it had been changed elsewhere — the delete wins, with "Undo delete". */
  | { kind: "deletedChanged"; id: string; by: string | null; theirs: Item }
  /** B5: a rule clamped the result (two devices took the last skein). */
  | { kind: "clamped"; id: string });

/** The copy that came: the item (null: deleted), its rev and who wrote it last. */
export interface Theirs {
  item: Item | null;
  rev: number;
  changedBy: string | null;
  /** When (ms); absent: the server didn't say. */
  at?: number;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * What to tell about one item: `entries` (pending, as they were before this copy came), `theirs` (the copy), what the
 * rebase made of them, `me` (this device's client id), `view` (what the person saw before).
 */
export function noticesFor(theirs: Theirs, entries: readonly Entry[], rebased: Rebased, me: string, before: Item | null): Notice[] {
  // our own write coming back, or nothing waiting: nothing to say
  if (!entries.length || theirs.changedBy === me) return [];
  const id = entries[0]!.id, itemKind = entries[0]!.kind, out: Notice[] = [];
  if (!theirs.item) {
    if (rebased.dropped.length) out.push({ kind: "deletedElsewhere", itemKind, id, by: theirs.changedBy, ours: before });
  } else {
    const fields = new Set<string>();
    let deleting = false, mineAt = 0;
    for (const e of entries) {
      const def = changeOf(e.change);
      if (!def) continue;
      if (def.writes["*"] && e.change.endsWith(".remove")) {
        // our delete over a copy changed since we last saw it
        if (theirs.rev > e.baseRev) deleting = true;
        continue;
      }
      const set = def.fieldsOf ? def.fieldsOf(...(e.args as never[])) : def.writes["*"] ? Object.keys({ ...(e.base ?? {}), ...theirs.item }).filter((f) => f !== "id") : setFields(def);
      for (const f of set)
        if (e.base && !same(e.base[f], theirs.item[f])) {
          fields.add(f);
          mineAt = Math.max(mineAt, e.at ?? 0);
        }
    }
    if (deleting) out.push({ kind: "deletedChanged", itemKind, id, by: theirs.changedBy, theirs: theirs.item });
    else if (fields.size) out.push({ kind: "overridden", itemKind, id, fields: [...fields].sort(), by: theirs.changedBy, theirs: theirs.item, ...(theirs.at ? { at: theirs.at } : {}), ...(mineAt ? { mineAt } : {}) });
  }
  if (rebased.clamped.length) out.push({ kind: "clamped", itemKind, id });
  return out;
}
