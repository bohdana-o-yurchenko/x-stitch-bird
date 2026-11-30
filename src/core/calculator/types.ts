import type { ColorEntry } from "../color/colorEntry";
import type { CalcSettings } from "./fabric";

/** One thread to buy: every stitch made with it, the floss that takes and the skeins to buy (tails and ease in). */
export interface ThreadLine {
  item: ColorEntry;
  stitches: number;
  /** Six-strand floss as it comes off the skein. */
  metres: number;
  skeins: number;
}

/** One bead to buy (ease in), and in how many packs when the brand sells them by count. */
export interface BeadLine {
  item: ColorEntry;
  beads: number;
  packs?: number;
}

/** What to buy (SPEC §15.67), worked out with these settings. */
export interface ShoppingList {
  threads: ThreadLine[];
  beads: BeadLine[];
  settings: CalcSettings;
}
