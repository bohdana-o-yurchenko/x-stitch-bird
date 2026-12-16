import { skeinMetres } from "../calculator/skeins";
import type { ColorEntry } from "../color/colorEntry";
import { DEFAULT_PRECIOSA_SIZE, FABRIC_CUTS, PRECIOSA_SIZES } from "./stash";
import type { WantUnit } from "./wants";

/*
 * What a shop sells (tables redesign): a need in metres or beads said in skeins, packs, beads or grams, and the fabric
 * cuts to offer. Pure.
 */

/** The usual cuts and, when given, one's own size first ("35x50"). */
export const cutChoices = (own?: string) => [...new Set([...(own ? [own] : []), ...FABRIC_CUTS.map(([w, h]) => `${w}x${h}`)])];

/** The pieces to order for a need, the smallest first: the usual cuts it fits on (either way round), and its very size. */
export function cutsFor(w: number, h: number): string[] {
  const a = Math.ceil(w), b = Math.ceil(h);
  const cuts = FABRIC_CUTS.filter(([x, y]) => (x >= a && y >= b) || (x >= b && y >= a)).map(([x, y]) => `${x}x${y}`);
  return [...new Set([...cuts, `${Math.max(1, a)}x${Math.max(1, b)}`])];
}

/** What one of a shop's unit holds, in the colour's own measure (metres, beads). */
export function unitSize(unit: WantUnit, e: Pick<ColorEntry, "brand" | "pack"> | undefined): number {
  if (unit === "skeins") return skeinMetres({ brand: e?.brand ?? "" });
  if (unit === "packs") return e?.pack ?? 0;
  if (unit === "grams") return PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE];
  return 1;
}

/** An amount of metres or beads as whole shop units: skeins, packs; beads by tens, grams by fives. */
export function shopCount(unit: WantUnit, amount: number, e: Pick<ColorEntry, "brand" | "pack"> | undefined): number {
  if (amount <= 0) return 0;
  if (unit === "loose") return Math.ceil(amount / 10) * 10;
  if (unit === "grams") return Math.ceil(amount / unitSize(unit, e) / 5) * 5;
  const size = unitSize(unit, e);
  return size ? Math.ceil(amount / size - 1e-9) : 0;
}
