import { cutChoices, cutsFor, shopCount } from "@/core/stash/shop";
import type { WantUnit } from "@/core/stash/wants";

export { cutChoices, cutsFor };

/** What's to buy of a colour, in the shop's unit: skeins; packs, beads (by tens) or grams (by fives). */
export function needIn(unit: WantUnit, x: { skeins?: number; packs?: number; beads?: number } | undefined): number {
  if (!x) return 0;
  if (unit === "skeins") return x.skeins ?? 0;
  if (unit === "packs") return x.packs ?? 0;
  return shopCount(unit, x.beads ?? 0, undefined);
}
