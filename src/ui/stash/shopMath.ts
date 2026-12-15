import { libraryColor } from "@/core/catalog/catalog";
import { DEFAULT_PRECIOSA_SIZE, FABRIC_CUTS, PRECIOSA_SIZES } from "@/core/stash/stash";
import { WANT_STEP, wantUnitOf, type WantUnit } from "@/core/stash/wants";

/** The usual cuts and, when given, one's own size first ("35x50"). */
export const cutChoices = (own?: string) => [...new Set([...(own ? [own] : []), ...FABRIC_CUTS.map(([w, h]) => `${w}x${h}`)])];

/** The pieces to order for a need, the smallest first: the usual cuts it fits on (either way round), and its very size. */
export function cutsFor(w: number, h: number): string[] {
  const a = Math.ceil(w), b = Math.ceil(h);
  const cuts = FABRIC_CUTS.filter(([x, y]) => (x >= a && y >= b) || (x >= b && y >= a)).map(([x, y]) => `${x}x${y}`);
  return [...new Set([...cuts, `${Math.max(1, a)}x${Math.max(1, b)}`])];
}

/**
 * The amount a Shopping row offers to order: what's needed — else, for a colour nothing needs (the "To buy" filter
 * turned off), one step of its unit, so any colour can be ordered (quick wins QW2). Read-only rows show no amount.
 */
export function orderable(kind: "thread" | "bead", refId: string, need: number, canEdit: boolean): number {
  return need > 0 || !canEdit ? need : WANT_STEP[wantUnitOf(kind, libraryColor(refId))];
}

/** What's to buy of a colour, in the shop's unit: skeins; packs, beads (by tens) or grams (by fives). */
export function needIn(unit: WantUnit, x: { skeins?: number; packs?: number; beads?: number } | undefined): number {
  if (!x) return 0;
  if (unit === "skeins") return x.skeins ?? 0;
  if (unit === "packs") return x.packs ?? 0;
  if (unit === "loose") return Math.ceil((x.beads ?? 0) / 10) * 10;
  return Math.ceil((x.beads ?? 0) / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE] / 5) * 5;
}
