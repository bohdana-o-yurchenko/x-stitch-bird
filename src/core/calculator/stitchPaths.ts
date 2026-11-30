import type { PartialKindId, StitchTypeId } from "../pattern/types";
import type { CalcSettings } from "./fabric";

/*
 * How much of one strand one stitch takes (SPEC §15.67). Each stitch is worked on its own — a cross finished before
 * the next — the most floss-hungry way, so the estimate errs on the safe side. A strand goes over the front, along the
 * back to where the next leg starts, and through the base at every hole:
 *
 *   length = (front + back) × one cell + holes × the base's thickness (+ a little extra for knots and beads)
 */

export interface StitchPath {
  /** Front and back together, in cells. */
  cells: number;
  /** Times the strand goes through the base. */
  holes: number;
  /** Anything more, mm (a knot's wraps, the way through a bead). */
  mm?: number;
}

const D = Math.SQRT2;

/** Front: two diagonals; back: down one side, across to the next. */
export const FULL: StitchPath = { cells: 2 * D + 2, holes: 4 };
/** One diagonal and one side. */
export const HALF: StitchPath = { cells: D + 1, holes: 2 };

export const PARTIAL_PATHS: Readonly<Record<PartialKindId, StitchPath>> = {
  quarter: { cells: (D + 1) / 2, holes: 2 },
  petite: { cells: (D + 1) / 2, holes: 2 },
  // a half cross and a quarter, into the middle of the cell
  threeQuarter: { cells: 1.5 * (D + 1), holes: 3 },
};

export const crossPath = (st: StitchTypeId | undefined): StitchPath => (st === "half" || st === "halfb" || st === "point" ? HALF : FULL);

/** A straight line (backstitch, a line of a special stitch), `length` cells long: along the front, about as far back. */
export const linePath = (length: number): StitchPath => ({ cells: 2 * length, holes: 2 });

/** Around the needle per wrap, mm. */
export const KNOT_WRAP_MM = 3;
/** A French knot: its wraps, a stitch's worth on the back. Two wraps unless the key says otherwise. */
export const knotPath = (wraps = 2): StitchPath => ({ cells: 1, holes: 2, mm: wraps * KNOT_WRAP_MM });

/** Through a bead and back out, mm. */
export const BEAD_MM = 2;
export const withBead = (path: StitchPath): StitchPath => ({ ...path, mm: (path.mm ?? 0) + BEAD_MM });

/** One strand through one stitch, mm. */
export const strandMm = (path: StitchPath, s: Pick<CalcSettings, "cell" | "thickness">): number =>
  path.cells * s.cell + path.holes * s.thickness + (path.mm ?? 0);
