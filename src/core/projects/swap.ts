import { skeinMetres } from "../calculator/skeins";
import { calcSettings } from "../calculator/fabric";
import { crossMetres } from "../calculator/shopping";
import type { Held } from "./plan";
import type { BeadNeed, FabricNeed, ThreadNeed } from "./projects";

/*
 * Another colour for one of a project's (tables redesign, D1–D5): what's needed of it in floss or beads, what the
 * stash can give it, and which colours to offer first. Amounts in metres (floss) or beads. Pure.
 */

const round = (n: number) => Math.round(n * 10) / 10;

/** The need in the kind it would be stitched in: a bead is a cross in 2 strands, a cross a bead (`plan.asStitched`). */
export function needAs(need: ThreadNeed | BeadNeed, kind: "thread" | "bead", fabric: Pick<FabricNeed, "count" | "base"> | undefined): number {
  const per = crossMetres(calcSettings({ count: fabric?.count ?? 14, base: fabric?.base ?? "fabric" }));
  if ("metres" in need) return kind === "thread" ? need.metres : Math.ceil(need.metres / per - 1e-9);
  return kind === "bead" ? need.beads : round(need.beads * per);
}

export const skeinsOf = (metres: number, brand: string) => Math.ceil(metres / skeinMetres({ brand }) - 1e-9);

/** What of `have` a project can stitch with: what no other project has set aside. */
export function availableTo(held: Held | undefined, have: number, project: string | undefined): number {
  const own = held?.by.find((x) => x.project === project)?.amount ?? 0;
  return Math.max(0, round(have - (held?.booked ?? 0) + Math.min(own, held?.booked ?? 0)));
}

/** Of a need with so much to take: what comes from the stash, and what's still short. */
export function coverOf(need: number, available: number): { inStash: number; short: number } {
  return { inStash: Math.min(need, available), short: Math.max(0, round(need - available)) };
}

/** The offered colours: those the stash can give first, then nearest first; at most `n`. */
export function stashFirst<T extends { d: number; free: number }>(list: readonly T[], n: number): T[] {
  return [...list].sort((a, b) => Number(b.free > 0) - Number(a.free > 0) || a.d - b.d).slice(0, n);
}
