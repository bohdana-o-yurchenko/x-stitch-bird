import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS, cleanSpecialDef, OWN_SPECIAL, sameStitch } from "@/core/specials/specials";
import { account } from "@/persistence/cloud/accountPatterns";
import { accountSpecialApi } from "@/persistence/cloud/accountSpecials";
import { shortId } from "@/core/pattern/createPattern";

/*
 * My special stitches (SPEC §15.58, §15.62): the ones a person drew, for every pattern to turn on. Signed in they're
 * the account's (like one's own floss and beads), with a copy in this browser the editor reads at once; signed out,
 * this browser's only — and drawn so, they go up into the account at the next sign-in. A pattern keeps its own copy
 * of each one it has on, so files stay whole without the library.
 */

const LIBRARY_KEY = "stitchwork.mySpecials";
/** Of this browser's copies, the ones the account has (the rest were drawn signed out, or before it was reached). */
const SYNCED_KEY = "stitchwork.mySpecialsSynced";

function savedSynced(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(SYNCED_KEY) || "[]") as unknown;
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function saveSynced(ids: Iterable<string>) {
  try {
    localStorage.setItem(SYNCED_KEY, JSON.stringify([...ids]));
  } catch {
    // not remembered: the next sync works it out again
  }
}

/** Saved in the account too, when signed in; remembered as the account's once it took it. */
function upload(d: SpecialDef) {
  if (!account.signedIn) return;
  void accountSpecialApi.save(d).then((ok) => ok && saveSynced(new Set([...savedSynced(), d.id])));
}

export function savedLibrary(): SpecialDef[] {
  try {
    const v = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]") as unknown;
    return Array.isArray(v) ? v.map(cleanSpecialDef).filter((d): d is SpecialDef => !!d) : [];
  } catch {
    return [];
  }
}

function saveLibrary(list: SpecialDef[]) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(list));
  } catch {
    // private mode: kept in the pattern only
  }
}

/** Puts a stitch in the library, or updates the one with its id. */
export function keepInLibrary(d: SpecialDef): SpecialDef[] {
  const list = savedLibrary(), i = list.findIndex((o) => o.id === d.id);
  if (i >= 0) list[i] = d;
  else list.push(d);
  saveLibrary(list);
  upload(d);
  return list;
}

/**
 * Keeps a stitch drawn or changed outside a pattern (the Stitches page): its id when it's one being changed; the same
 * drawing as one the library has gives that one. Returns it as kept, or null when there's nothing to keep.
 */
export function saveInLibrary(d: Omit<SpecialDef, "id"> & { id?: string }): SpecialDef | null {
  const same = !d.id ? savedLibrary().find((o) => sameStitch(o, d)) : undefined;
  const id = d.id ?? same?.id ?? `${OWN_SPECIAL}${shortId("s").slice(2)}`;
  const def = cleanSpecialDef({ ...d, id, name: d.name || same?.name || "" });
  if (!def) return null;
  keepInLibrary(def);
  return def;
}

/** Takes a stitch out of the library (patterns that have it keep their copy). */
export function dropFromLibrary(id: string): SpecialDef[] {
  const list = savedLibrary().filter((d) => d.id !== id);
  saveLibrary(list);
  if (account.signedIn) {
    void accountSpecialApi.remove(id);
    const synced = savedSynced();
    synced.delete(id);
    saveSynced(synced);
  }
  return list;
}

/**
 * Brings this browser's copy in line with the account (signed in; else it's just this browser's): the account's
 * stitches come down; one deleted on another device goes here too; one drawn here signed out goes up. Returns the
 * library as it then is. The account out of reach: this browser's copy, untouched.
 */
export async function syncLibrary(): Promise<SpecialDef[]> {
  const local = savedLibrary();
  if (!account.signedIn) return local;
  const theirs = await accountSpecialApi.list();
  if (!theirs) return local;
  const synced = savedSynced(), ids = new Set(theirs.map((d) => d.id));
  // here only, never in the account: drawn signed out (the same drawing as one the account has is that one)
  const up = local.filter((d) => !ids.has(d.id) && !synced.has(d.id) && !theirs.some((o) => sameStitch(o, d)));
  const sent: SpecialDef[] = [];
  for (const d of up) if (await accountSpecialApi.save(d)) sent.push(d);
  const all = [...theirs, ...sent];
  saveLibrary(all);
  saveSynced(all.map((d) => d.id));
  return all;
}

/** Signing out: the account's stitches leave this browser; ones never in the account stay. */
export function forgetAccountSpecials() {
  const synced = savedSynced();
  saveLibrary(savedLibrary().filter((d) => !synced.has(d.id)));
  saveSynced([]);
}

/** Every special stitch there is to turn on: the built-in ones, then your own (SPEC §15.63 — on is all of them). */
export const everySpecialId = (): string[] => [...BUILT_IN_SPECIALS.map((d) => d.id), ...savedLibrary().map((d) => d.id)];
