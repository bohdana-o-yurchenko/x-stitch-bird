import type { ItemKindId } from "../items/items";
import { change, type ChangeDef } from "./change";

/*
 * Changes every kind has (B68 §7.3): put whole (a new item, an import, an Undo), remove, and `patch` — only the fields
 * a change touched. A field set to a value or taken away is "set" (the last one wins, told when it differs, §7.7);
 * a map field (a project's pins, overrides, subs…) is patched key by key, so two devices pinning two colours both keep
 * theirs. Stores make a patch from what an edit did (`diffPatch`), so any edit becomes a change the outbox can redo.
 */

type Item = { id: string } & Record<string, unknown>;

/** One field's change: a new value, gone, or (a map) some keys set and some taken away (null). */
export type FieldPatch = { set: unknown } | { del: true } | { map: Record<string, unknown> };
export type Patch = Record<string, FieldPatch>;

const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** What turned `before` into `after`, field by field (maps key by key). */
export function diffPatch(before: Item, after: Item): Patch {
  const out: Patch = {};
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (k === "id") continue;
    const a = before[k], b = after[k];
    if (same(a, b)) continue;
    if (b === undefined) out[k] = { del: true };
    else if (isMap(a) && isMap(b) && Object.values({ ...a, ...b }).every((x) => !isMap(x) && !Array.isArray(x))) {
      const map: Record<string, unknown> = {};
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[key], b[key])) map[key] = b[key] === undefined ? null : b[key];
      out[k] = { map };
    } else out[k] = { set: b };
  }
  return out;
}

/** The patch on an item. */
export function applyPatch(item: Item, patch: Patch): Item {
  const next: Item = { ...item };
  for (const [k, p] of Object.entries(patch)) {
    if ("del" in p) delete next[k];
    else if ("set" in p) next[k] = structuredClone(p.set);
    else {
      const m: Record<string, unknown> = { ...(isMap(next[k]) ? (next[k] as Record<string, unknown>) : {}) };
      for (const [key, v] of Object.entries(p.map)) {
        if (v === null) delete m[key];
        else m[key] = v;
      }
      next[k] = m;
    }
  }
  return next;
}

/** The fields a patch sets (maps merge key by key — not "set" as a whole). */
export const patchSets = (patch: Patch) => Object.entries(patch).filter(([, p]) => !("map" in p)).map(([k]) => k);

export function genericChanges(kind: ItemKindId): Record<string, ChangeDef<Item, never[]>> {
  const defs = {
    [`${kind}.put`]: change({ kind, writes: { "*": "set" }, run: (_item: Item | null, next: Item) => ({ item: next }) }),
    [`${kind}.remove`]: change({ kind, writes: { "*": "set" }, run: (item: Item | null) => (item ? { item: null } : "nothing") }),
    [`${kind}.patch`]: change({
      kind,
      writes: { "*": "set" },
      fieldsOf: (patch: Patch) => patchSets(patch),
      run: (item: Item | null, patch: Patch) => (item ? { item: applyPatch(item, patch) } : "nothing"),
    }),
  };
  return defs as unknown as Record<string, ChangeDef<Item, never[]>>;
}
