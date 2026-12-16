import { cleanSpecialDef, sameStitch } from "@/core/specials/specials";
import { cleanPreset, sameUses } from "@/core/presets/presets";
import type { ItemKindId } from "@/core/items/items";
import { cleanCheck } from "@/core/items/moved";
import type { Item } from "@/core/sync/rebase";
import { validTipState, type TipState } from "@/core/tips/tips";
import type { SpecialDef } from "@/core/pattern/types";
import type { UsesPreset } from "@/core/presets/presets";
import { RETIRED, retiredKey, type RetiredName } from "@/core/storageKey";
import type { SyncEngine } from "./engine";

/*
 * Bringing a person's things into the records (B68 §7.1, §15.7, §20.2):
 * - once, the localStorage keys they used to live in (`mySpecials`, `myPresets`, `readerChecks`, `tips` and the
 *   "synced ids" lists) — read into the open database, then removed;
 * - at sign-in, the guest's database — adopted into the account: the same drawing, the same preset, a check the
 *   account has are those, not copies; tips merged. The guest's copy goes only once the account has every one.
 */

/** What works signed out: kept in the guest's database. */
export const GUEST_KINDS: readonly ItemKindId[] = ["special", "preset", "check", "tips"];

export interface Legacy {
  items: { kind: ItemKindId; item: Item }[];
  /** The keys read: removed once their items are kept. */
  keys: string[];
}

const json = (storage: Storage, key: string): unknown => {
  try {
    return JSON.parse(storage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

/**
 * The person's things still in localStorage (before B68 step B). Signed in, the ones the "synced ids" lists say the
 * account has already are left to the pull (only those never sent are brought in); signed out, all of them.
 */
export function legacyItems(storage: Storage, signedIn: boolean): Legacy {
  const key = retiredKey;
  const keys = RETIRED.map(key).filter((k) => storage.getItem(k) !== null);
  const synced = (k: RetiredName) => new Set(signedIn ? ((json(storage, key(k)) as string[] | null) ?? []) : []);
  const items: Legacy["items"] = [];
  const specialsSynced = synced("mySpecialsSynced"), presetsSynced = synced("myPresetsSynced");
  for (const v of (json(storage, key("mySpecials")) as unknown[] | null) ?? []) {
    const d = cleanSpecialDef(v);
    if (d && d.name && d.id.startsWith("own:") && !specialsSynced.has(d.id)) items.push({ kind: "special", item: d as unknown as Item });
  }
  for (const v of (json(storage, key("myPresets")) as unknown[] | null) ?? []) {
    const p = cleanPreset(v);
    if (p && !presetsSynced.has(p.id)) items.push({ kind: "preset", item: p as unknown as Item });
  }
  for (const v of (json(storage, key("readerChecks")) as unknown[] | null) ?? []) {
    const c = cleanCheck(v);
    if (c) items.push({ kind: "check", item: c as unknown as Item });
  }
  const tips = json(storage, key("tips"));
  if (validTipState(tips)) items.push({ kind: "tips", item: { ...(tips as TipState), id: "tips" } as unknown as Item });
  return { items, keys };
}

/**
 * Puts things into an open database, not twice: a special stitch with the same drawing as one there is that one; a
 * preset with the same name and uses too; a check the database has stays; tips merge. The keys put.
 */
export async function bringIn(engine: SyncEngine, items: Legacy["items"]): Promise<[ItemKindId, string][]> {
  const have = (kind: ItemKindId) => [...engine.items(kind).values()];
  const changes: { kind: ItemKindId; id: string; change: string; args: unknown[] }[] = [];
  for (const { kind, item } of items) {
    if (kind === "special" && have("special").some((d) => d.id === item.id || sameStitch(d as unknown as SpecialDef, item as unknown as SpecialDef))) continue;
    if (kind === "preset" && have("preset").some((p) => p.id === item.id || ((p as unknown as UsesPreset).name === (item as unknown as UsesPreset).name && sameUses((p as unknown as UsesPreset).uses, (item as unknown as UsesPreset).uses)))) continue;
    if (kind === "check" && engine.get("check", item.id)) continue;
    if (kind === "tips") {
      const { id: _, ...state } = item;
      void _;
      changes.push({ kind, id: "tips", change: "tips.merge", args: [state] });
      continue;
    }
    changes.push({ kind, id: item.id, change: `${kind}.put`, args: [item] });
  }
  if (changes.length) await engine.applyMany(changes);
  return changes.map((c) => [c.kind, c.id]);
}
