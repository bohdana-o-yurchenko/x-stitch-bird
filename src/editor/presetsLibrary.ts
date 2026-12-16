import { cleanPreset, isBuiltInPreset, MAX_PRESETS, OWN_PRESET, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import { shortId } from "@/core/pattern/createPattern";
import { local } from "@/core/storageKey";
import { itemsWhenOpen, overlaid } from "./sync/open";

/*
 * My presets for a new pattern (SPEC §15.64) — records of the kind `preset` (B68 step B): the account's when signed
 * in, the guest's database signed out (adopted at the next sign-in, the same one not twice). Which one this device
 * used last is a hint, kept in localStorage (`lastPreset`).
 */

const clean = (list: unknown[]) => list.map(cleanPreset).filter((p): p is UsesPreset => !!p);
const presets = overlaid<UsesPreset>("preset");

/** My presets, in the order saved. */
export function savedPresets(): UsesPreset[] {
  return clean(presets.list());
}

/** Saves what a pattern uses as a new preset; null when there's no name, or already as many as there may be. */
export function savePreset(name: string, uses: PatternUses): UsesPreset | null {
  if (savedPresets().length >= MAX_PRESETS) return null;
  const p = cleanPreset({ id: `${OWN_PRESET}${shortId("p").slice(2)}`, name, uses });
  if (!p) return null;
  presets.put(p);
  return p;
}

/** Renames one of mine; the list as it then is. */
export function renamePreset(id: string, name: string): UsesPreset[] {
  const list = savedPresets(), i = list.findIndex((p) => p.id === id), p = i >= 0 ? cleanPreset({ ...list[i], name }) : null;
  if (!p) return list;
  presets.put(p, "preset.patch", [{ name: { set: p.name } }]);
  return savedPresets();
}

/** Deletes one of mine; the list as it then is. */
export function dropPreset(id: string): UsesPreset[] {
  presets.remove(id);
  if (lastPreset() === id) rememberPreset(null);
  return savedPresets();
}

/** A preset deleted a moment ago, put back as it was; the list as it then is. */
export function restorePreset(p: UsesPreset): UsesPreset[] {
  presets.put(p);
  return savedPresets();
}

/** My presets once the open database has them (the account's after its first read). */
export async function syncPresets(): Promise<UsesPreset[]> {
  return clean(await itemsWhenOpen("preset"));
}


/** The preset a new pattern was last made with (built in or mine), if it's still there. */
export function lastPreset(): string | null {
  let id: string | null = null;
  try {
    id = local.get("lastPreset");
    // before B68 it was stored as JSON
    if (id?.startsWith('"')) id = JSON.parse(id) as string;
  } catch {
    id = null;
  }
  return id && (isBuiltInPreset(id) || savedPresets().some((p) => p.id === id)) ? id : null;
}

export function rememberPreset(id: string | null) {
  try {
    if (id) local.set("lastPreset", id);
    else local.remove("lastPreset");
  } catch {
    // private mode: not remembered
  }
}
