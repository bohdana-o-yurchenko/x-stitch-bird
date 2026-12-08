import { specialsLayer } from "@/core/layers/specials";
import type { KeyIndex, Pattern, Point, Segment, SpecialDef, SpecialStitch } from "@/core/pattern/types";
import { cleanSpecialDef, isBuiltInSpecial, OWN_SPECIAL, placeSpecialAt, sameStitch, specialDef, specialLines, specialOrigin, turnedSize, turnOf, usedSpecials } from "@/core/specials/specials";
import { shortId } from "@/core/pattern/createPattern";
import { mirrorTransforms } from "@/core/transform/mirror";
import type { Editor } from "../createEditor";
import { everySpecialId, keepInLibrary, savedLibrary } from "../specialsLibrary";

/*
 * Special stitches in the editor (SPEC §15.58): placing one (turned as the toolbar says), and the pattern's list of
 * those turned on — built-in ones and one's own, kept in this browser's library (editor/specialsLibrary) and copied
 * into each pattern that turns them on.
 */

/** The special stitch entry `k` places, its block's middle on `cell`, kept inside the chart; null when it doesn't fit. */
export function specialUnder(ed: Editor, cell: Point, k: KeyIndex): { stitch: SpecialStitch; def: SpecialDef } | null {
  const p = ed.doc, e = p.key[k], def = e?.t === "special" ? specialDef(p, e.special) : undefined;
  if (!def) return null;
  const m = turnOf(ed.state.specialTurn), size = turnedSize(def, m);
  if (size.w > p.w || size.h > p.h) return null;
  const o = specialOrigin(size, cell);
  const x = Math.min(Math.max(0, o.x), p.w - size.w), y = Math.min(Math.max(0, o.y), p.h - size.h);
  return { stitch: placeSpecialAt(def, x, y, k, m), def };
}

/** The stitch and its mirror images (mirror mode, SPEC §15.3), each once. */
function withMirrors(ed: Editor, s: SpecialStitch): SpecialStitch[] {
  const size = { w: ed.doc.w, h: ed.doc.h }, out = [s];
  for (const t of mirrorTransforms(ed.state.mirror)) {
    const m = specialsLayer.transform([s], t, size, { repoint: (k) => k })[0]!;
    if (!out.some((o) => o.x === m.x && o.y === m.y && o.w === m.w && o.h === m.h)) out.push(m);
  }
  return out;
}

/**
 * Places a special stitch of entry `k` on `cell`, mirrored as mirror mode says. A block that already holds one keeps
 * it unless overriding. Returns the stitch placed, or null.
 */
export function placeSpecial(ed: Editor, cell: Point, k: KeyIndex): SpecialStitch | null {
  const at = specialUnder(ed, cell, k);
  if (!at) return null;
  const v = ed.doc.layers.specials;
  for (const s of withMirrors(ed, at.stitch)) {
    const there = v.findIndex((o) => o.x === s.x && o.y === s.y && o.w === s.w && o.h === s.h);
    if (there >= 0 && !ed.state.override) continue;
    if (there >= 0) v.splice(there, 1);
    v.push(s);
  }
  return at.stitch;
}

/** The lines a special stitch would add under the pointer, mirror images included: the hover preview. */
export function specialPreview(ed: Editor, cell: Point, k: KeyIndex): Segment[] | null {
  const at = specialUnder(ed, cell, k);
  if (!at) return null;
  return withMirrors(ed, at.stitch).flatMap((s) => specialLines(s, at.def));
}

/** Turns the next special stitch a quarter: clockwise (1) or back (-1). */
export function turnSpecial(ed: Editor, by: number) {
  ed.store.setState({ specialTurn: (((ed.state.specialTurn + by) % 4) + 4) % 4 });
  // the preview under the pointer follows
  const cell = ed.state.hoverCell, k = ed.state.activeEntry;
  if (cell && ed.doc.key[k]?.t === "special") ed.setOverlay({ linePreview: (() => { const lines = specialPreview(ed, cell, k); return lines && { lines, key: k }; })() });
}

/** The active entry is a special stitch: the toolbar's brush sizes turn into ↺ ↻. */
export const specialActive = (ed: Pick<Editor, "doc" | "state">) => ed.doc.key[ed.state.activeEntry]?.t === "special";

// ── the pattern's list ────────────────────────────────────────────────────────────────────────────────────────────

/** Every special stitch to choose from: built-in, the pattern's own, then the library's not in the pattern. */
export function specialChoices(p: Pick<Pattern, "specialDefs">, library: readonly SpecialDef[] = savedLibrary()): { own: SpecialDef[]; inLibrary: Set<string> } {
  const mine = Object.values(p.specialDefs ?? {});
  const own = [...mine, ...library.filter((d) => !mine.some((o) => o.id === d.id))];
  return { own, inLibrary: new Set(library.map((d) => d.id)) };
}

/** A stitch from the library goes into the pattern before it can be turned on there. */
function bringIn(p: Pattern, id: string): boolean {
  if (isBuiltInSpecial(id) || p.specialDefs?.[id]) return true;
  const d = savedLibrary().find((o) => o.id === id);
  if (!d) return false;
  (p.specialDefs ??= {})[id] = d;
  return true;
}

/**
 * Turns special stitch `id` on or off in the pattern. One the key uses stays on (said in a toast). Returns whether it
 * changed.
 */
export function setSpecialOn(ed: Editor, id: string, on: boolean): boolean {
  const p = ed.doc, list = p.specialsOn ?? [];
  if (on === list.includes(id)) return false;
  if (!on && usedSpecials(p).has(id)) {
    ed.toast("specials.usedInKey");
    return false;
  }
  if (on && !bringIn(p, id)) return false;
  p.specialsOn = on ? [...list, id] : list.filter((x) => x !== id);
  ed.changed({ keys: true });
  return true;
}

/**
 * Special stitches on or off for the whole pattern (SPEC §15.63): on, all of them — built in and your own; off, only
 * while the key uses none.
 */
export function setSpecialsEnabled(ed: Editor, on: boolean): boolean {
  const p = ed.doc;
  if (on === !!p.specialsOn) return false;
  if (!on && usedSpecials(p).size) {
    ed.toast("specials.usedInKey");
    return false;
  }
  if (on) p.specialsOn = everySpecialId().filter((id) => bringIn(p, id));
  else delete p.specialsOn;
  ed.changed({ keys: true });
  return true;
}

/** Turns on the ones in `ids` for a pattern just made (the New dialog); own ones come from the library. */
export function applySpecials(p: Pattern, ids: readonly string[] | null) {
  if (!ids) return void delete p.specialsOn;
  p.specialsOn = ids.filter((id) => bringIn(p, id));
}

/** A special stitch as drawn in the editor: its id when it's one being changed. */
export type SpecialDraft = Omit<SpecialDef, "id"> & { id?: string };

/**
 * Keeps a special stitch drawn (or changed) by the user: in the pattern, turned on, and in the library. The same
 * drawing as one the pattern or library has gives that one, not a copy. A stitch the chart has keeps its size.
 * Returns its id, or "" when refused.
 */
export function saveOwnSpecial(ed: Editor, d: SpecialDraft): string {
  const p = ed.doc, library = savedLibrary();
  const changing = d.id ? specialDef(p, d.id) ?? library.find((o) => o.id === d.id) : undefined;
  if (changing && placedOf(p, changing.id) && (changing.w !== d.w || changing.h !== d.h)) {
    ed.toast("specials.sizeLocked");
    return "";
  }
  const same = !changing ? [...Object.values(p.specialDefs ?? {}), ...library].find((o) => sameStitch(o, d)) : undefined;
  const id = changing?.id ?? same?.id ?? `${OWN_SPECIAL}${shortId("s").slice(2)}`;
  const def = cleanSpecialDef({ ...(same ?? {}), ...d, id, name: d.name || same?.name || "" });
  if (!def) return "";
  (p.specialDefs ??= {})[id] = def;
  keepInLibrary(def);
  if (!p.specialsOn?.includes(id)) p.specialsOn = [...(p.specialsOn ?? []), id];
  ed.changed({ keys: true });
  // what was done, said (B65: every change says so)
  ed.toast("toasts.specialSaved", { name: def.name || id });
  return id;
}

/** How many of special stitch `id` the chart has. */
export const placedOf = (p: Pattern, id: string) => p.layers.specials.filter((s) => s.def === id && p.key[s.k]).length;
