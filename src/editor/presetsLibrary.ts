import { shortId } from "@/core/pattern/createPattern";
import { cleanPreset, isBuiltInPreset, MAX_PRESETS, OWN_PRESET, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import { account } from "@/persistence/cloud/accountPatterns";
import { accountPresetApi } from "@/persistence/cloud/accountPresets";
import { type KeyName, local } from "@/core/storageKey";

/*
 * My presets for a new pattern (SPEC §15.64): saved from the New dialog or the side panel. Signed in they're the
 * account's, with a copy in this browser read at once; signed out, this browser's only — and saved so, they go up into
 * the account at the next sign-in. Also remembered here: the preset last used, which the New dialog opens on.
 */

const PRESETS_KEY = "myPresets";
/** Of this browser's copies, the ones the account has (the rest were saved signed out, or before it was reached). */
const SYNCED_KEY = "myPresetsSynced";
const LAST_KEY = "lastPreset";

function read<T>(key: KeyName, fallback: T): T {
  try {
    const v = local.get(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

function write(key: KeyName, v: unknown) {
  try {
    local.set(key, JSON.stringify(v));
  } catch {
    // private mode: not remembered
  }
}

const savedSynced = () => new Set(([] as unknown[]).concat(read<unknown>(SYNCED_KEY, [])).filter((x): x is string => typeof x === "string"));
const saveSynced = (ids: Iterable<string>) => write(SYNCED_KEY, [...ids]);

/** This browser's copy of my presets, in the order saved. */
export function savedPresets(): UsesPreset[] {
  const v = read<unknown>(PRESETS_KEY, []);
  return Array.isArray(v) ? v.map(cleanPreset).filter((p): p is UsesPreset => !!p) : [];
}

const savePresets = (list: UsesPreset[]) => write(PRESETS_KEY, list);

function upload(p: UsesPreset) {
  if (!account.signedIn) return;
  void accountPresetApi.save(p).then((ok) => ok && saveSynced(new Set([...savedSynced(), p.id])));
}

/** Saves what a pattern uses as a new preset; null when there's no name, or already as many as there may be. */
export function savePreset(name: string, uses: PatternUses): UsesPreset | null {
  const list = savedPresets();
  if (list.length >= MAX_PRESETS) return null;
  const p = cleanPreset({ id: `${OWN_PRESET}${shortId("p").slice(2)}`, name, uses });
  if (!p) return null;
  savePresets([...list, p]);
  upload(p);
  return p;
}

/** Renames one of mine; the list as it then is. */
export function renamePreset(id: string, name: string): UsesPreset[] {
  const list = savedPresets(), i = list.findIndex((p) => p.id === id), p = i >= 0 ? cleanPreset({ ...list[i], name }) : null;
  if (!p) return list;
  list[i] = p;
  savePresets(list);
  upload(p);
  return list;
}

/** Deletes one of mine; the list as it then is. */
export function dropPreset(id: string): UsesPreset[] {
  const list = savedPresets().filter((p) => p.id !== id);
  savePresets(list);
  if (account.signedIn) {
    void accountPresetApi.remove(id);
    const synced = savedSynced();
    synced.delete(id);
    saveSynced(synced);
  }
  if (lastPreset() === id) rememberPreset(null);
  return list;
}

/**
 * Brings this browser's copy in line with the account (signed in; else it's just this browser's): the account's come
 * down, one deleted on another device goes here too, one saved here signed out goes up. The account out of reach:
 * this browser's copy, untouched.
 */
export async function syncPresets(): Promise<UsesPreset[]> {
  const local = savedPresets();
  if (!account.signedIn) return local;
  const theirs = (await accountPresetApi.list())?.map(cleanPreset).filter((p): p is UsesPreset => !!p);
  if (!theirs) return local;
  const synced = savedSynced(), ids = new Set(theirs.map((p) => p.id));
  const up = local.filter((p) => !ids.has(p.id) && !synced.has(p.id));
  const sent: UsesPreset[] = [];
  for (const p of up) if (await accountPresetApi.save(p)) sent.push(p);
  const all = [...theirs, ...sent];
  savePresets(all);
  saveSynced(all.map((p) => p.id));
  return all;
}

/** Signing out: the account's presets leave this browser; ones never in the account stay. */
export function forgetAccountPresets() {
  const synced = savedSynced();
  savePresets(savedPresets().filter((p) => !synced.has(p.id)));
  saveSynced([]);
}

/** The preset a new pattern was last made with (built in or mine), if it's still there. */
export function lastPreset(): string | null {
  const id = read<unknown>(LAST_KEY, null);
  return typeof id === "string" && (isBuiltInPreset(id) || savedPresets().some((p) => p.id === id)) ? id : null;
}

export const rememberPreset = (id: string | null) => write(LAST_KEY, id);
