import { libraryColor } from "@/core/catalog/catalog";
import { DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES } from "@/core/stash/stash";
import { cutChoices, cutsFor } from "@/core/stash/shop";
import { WANT_STEP, wantUnitOf, type WantUnit } from "@/core/stash/wants";

export { cutChoices, cutsFor };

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
