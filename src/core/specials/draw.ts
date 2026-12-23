import type { SpecialLine } from "../pattern/types";
import { MAX_SPECIAL } from "./specials";

/* The rules of drawing a special stitch of one's own (SPEC §15.58). */

/** The same stitch, whichever end it starts from. */
export const sameLine = (a: SpecialLine, b: SpecialLine) =>
  (a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2) || (a.x1 === b.x2 && a.y1 === b.y2 && a.x2 === b.x1 && a.y2 === b.y1);

/** 1–12 cells; anything else typed (empty, 0, 99, 2.5) is the nearest of those, 1 when there's no number. */
export const clampSize = (n: number) => (Number.isFinite(n) ? Math.min(MAX_SPECIAL, Math.max(1, Math.round(n))) : 1);

/** The stitch is inside a block of `w` × `h` cells. */
export const fits = (l: SpecialLine, w: number, h: number) => Math.max(l.x1, l.x2) <= w && Math.max(l.y1, l.y2) <= h;
