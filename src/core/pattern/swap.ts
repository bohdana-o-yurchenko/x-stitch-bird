import { entryPlacement, type Placement } from "../entryKinds/registry";
import { specialDef } from "../specials/specials";
import { clearUnder } from "./occupancy";
import type { KeyEntry, KeyIndex, Pattern } from "./types";

/*
 * Swapping what an entry on the chart is (SPEC §15.61): one kind of stitch may become another when both sit on the
 * chart the same way — so every stitch already drawn has a place to go:
 *  - in a cell: cross (whole or half), floss + bead, bead in a cell
 *  - on a grid point: French knot, bead between cells, floss + bead between cells
 *  - lines: backstitch; blocks: a special stitch, only for another of the same size
 * Never across those (a bead in a cell has no one corner to go to, a line no cell). A cross also used for ¾, ¼ and
 * petites stays floss: those need it. What can no longer share a cell with the swapped stitch goes (undo brings it
 * back) — the same rules as drawing with override (core/pattern/occupancy).
 */

export type SwapRefusal = "placement" | "partials" | "specialSize";

/** The way of sitting on the chart an entry has; entries swap only within one. */
export const swapPlacement = (e: Pick<KeyEntry, "t" | "st">): Placement => entryPlacement(e);

/** The entry has ¾, ¼ or petite stitches on the chart. */
export const hasPartials = (p: Pattern, k: KeyIndex): boolean => [...p.layers.partials.values()].some((l) => l.some((s) => s.k === k));

/** Why entry `k` (on the chart) can't become `after`, or null when it can. */
export function swapRefusal(p: Pattern, k: KeyIndex, after: Pick<KeyEntry, "t" | "st" | "special">): SwapRefusal | null {
  const before = p.key[k];
  if (!before) return null;
  if (swapPlacement(before) !== swapPlacement(after)) return "placement";
  if (after.t !== "thread" && before.t === "thread" && hasPartials(p, k)) return "partials";
  if (after.t === "special") {
    const was = specialDef(p, before.special), now = specialDef(p, after.special);
    if (was && now && (was.w !== now.w || was.h !== now.h)) return "specialSize";
  }
  return null;
}

/**
 * Moves the cells of entry `from` (within `mask`, when given) to entry `to` — into the beads layer for a bead, the
 * stitches layer otherwise — and drops whatever can't share a cell with it now. `to` may be `from` itself, already
 * changed in the key. Partial stitches keep their entry. Returns how many other stitches went.
 */
export function moveCells(p: Pattern, from: KeyIndex, to: KeyIndex, mask?: Uint8Array): number {
  const { stitches, beads, partials } = p.layers, e = p.key[to];
  if (!e || swapPlacement(e) !== "cell") return 0;
  const others = (i: number) => (stitches[i] && stitches[i] !== to ? 1 : 0) + (beads[i] && beads[i] !== to ? 1 : 0) + (partials.get(i)?.length ?? 0);
  let gone = 0;
  for (let i = 0; i < stitches.length; i++) {
    if ((stitches[i] !== from && beads[i] !== from) || (mask && !mask[i])) continue;
    if (stitches[i] === from) stitches[i] = 0;
    if (beads[i] === from) beads[i] = 0;
    const before = others(i);
    if (e.t === "bead") beads[i] = to;
    else stitches[i] = to;
    clearUnder(p, i, e);
    gone += before - others(i);
  }
  return gone;
}

/** Special stitches of entry `k` (within `mask`) take its drawing, after it changed to another of the same size. */
export function retargetSpecials(p: Pattern, k: KeyIndex, mask?: Uint8Array) {
  const def = specialDef(p, p.key[k]?.special);
  if (!def) return;
  for (const s of p.layers.specials) if (s.k === k && (!mask || mask[s.y * p.w + s.x])) s.def = def.id;
}
