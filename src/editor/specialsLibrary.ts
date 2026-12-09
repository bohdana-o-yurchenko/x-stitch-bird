import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS, cleanSpecialDef, OWN_SPECIAL, sameStitch } from "@/core/specials/specials";
import { shortId } from "@/core/pattern/createPattern";
import { itemsWhenOpen, onKind, overlaid } from "./sync/open";

/*
 * My special stitches (SPEC §15.58, §15.62): the ones a person drew, for every pattern to turn on — records of the kind
 * `special` (B68 step B): the account's when signed in, the guest's database signed out (adopted into the account at
 * the next sign-in, the same drawing not twice). A pattern keeps its own copy of each one it has on, so files stay
 * whole without the library.
 */

const clean = (list: unknown[]) => list.map(cleanSpecialDef).filter((d): d is SpecialDef => !!d);
const library = overlaid<SpecialDef>("special");

export function savedLibrary(): SpecialDef[] {
  return clean(library.list());
}

/** Puts a stitch in the library, or updates the one with its id. */
export function keepInLibrary(d: SpecialDef): SpecialDef[] {
  library.put(d);
  return savedLibrary();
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
  library.remove(id);
  return savedLibrary();
}

/** The library once the open database has it (the account's after its first read). */
export async function syncLibrary(): Promise<SpecialDef[]> {
  return clean(await itemsWhenOpen("special"));
}

/** Signing out: nothing to do — the account's database closes, the guest's opens (B68 §7.1). */
export function forgetAccountSpecials() {}

/** Every special stitch there is to turn on: the built-in ones, then your own (SPEC §15.63 — on is all of them). */
export const everySpecialId = (): string[] => [...BUILT_IN_SPECIALS.map((d) => d.id), ...savedLibrary().map((d) => d.id)];

/** Told when the library changes — here, in another tab, or synced from another device. */
export const onSpecials = (f: () => void) => onKind("special", f);
