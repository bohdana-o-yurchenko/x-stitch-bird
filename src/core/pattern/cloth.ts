import { DEFAULT_FABRIC } from "./createPattern";
import type { Pattern } from "./types";

/*
 * A new design has no real fabric, only an abstract cloth of so many threads: it is transparent, drawn on the screen in the
 * tone of the look (`--chart-cloth`). Only the design's own `clearCloth` says so, never its colour: one made before keeps
 * its cream. An app that doesn't know the field keeps it while its person changes the colour: so it counts only while
 * nothing else was chosen.
 */

/** Whether the cloth has no colour of its own. */
export const isClear = (p: Pick<Pattern, "clearCloth" | "fabric" | "fabricRef">): boolean =>
  !!p.clearCloth && !p.fabricRef && p.fabric.toLowerCase() === DEFAULT_FABRIC.toLowerCase();

/** The colour it is drawn in. `tone`: the look's, on the screen; without it (files, pictures) a transparent one is cream. */
export const clothColour = (p: Pick<Pattern, "clearCloth" | "fabric" | "fabricRef">, tone?: string): string => (tone && isClear(p) ? tone : p.fabric);

/** A design just begun, not read from a file: transparent, unless it was given a colour. */
export function startClear(p: Pattern): Pattern {
  p.clearCloth = true;
  if (!isClear(p)) delete p.clearCloth;
  return p;
}
