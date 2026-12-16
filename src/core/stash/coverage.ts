/*
 * How the stash covers what the open projects need of one colour (tables redesign): the status dot and the meter's parts.
 * Amounts in the colour's own unit (metres, beads, pieces). Pure.
 */

/** ✓ in hand · → on its way · ! short · • free, or by hand. */
export type DotKind = "ok" | "way" | "miss" | "free";

export interface Supply {
  have: number;
  /** On its way. */
  coming: number;
  need: number;
}

/** The meter's parts: of what's needed, what's in hand, on its way, still missing; and what's in hand beyond it. */
export function meterParts({ have, coming, need }: Supply): { have: number; coming: number; missing: number; spare: number } {
  const inHand = Math.min(have, need), way = Math.min(coming, need - inHand);
  return { have: inHand, coming: way, missing: round(need - inHand - way), spare: round(Math.max(0, have - need)) };
}

/** A gallery tile's dot: covers the projects, will once orders arrive, still missing; in the stash and unneeded; none. */
export function supplyDot(s: Supply): DotKind | null {
  if (s.need <= 0) return s.have > 0 ? "free" : null;
  if (s.have >= s.need) return "ok";
  return meterParts(s).missing > 0 ? "miss" : "way";
}

const round = (n: number) => Math.round(n * 10) / 10;
