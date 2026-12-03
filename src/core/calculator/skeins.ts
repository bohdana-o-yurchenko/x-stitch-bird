import type { ColorEntry } from "../color/colorEntry";

/** Floss comes as six strands twisted together. */
export const STRANDS_PER_SKEIN = 6;

/** A skein's length by brand, metres (SPEC §15.67); Avrora mostly comes in kits — taken as 8 m. */
export const SKEIN_METRES: Readonly<Record<string, number>> = { DMC: 8, Anchor: 8, Madeira: 10, Dimensions: 8, Avrora: 8, CXC: 8 };
/** Any other brand, one's own, a numbered organizer. */
export const USUAL_SKEIN_METRES = 8;

export const skeinMetres = (thread: Pick<ColorEntry, "brand">): number => SKEIN_METRES[thread.brand] ?? USUAL_SKEIN_METRES;

/** Metres as shown: one decimal, and never 0 for a thread that is used. */
export const shownMetres = (metres: number): number => (metres > 0 ? Math.max(0.1, Math.round(metres * 10) / 10) : 0);

/** Whole skeins for `metres` (a hair over a skein is not two). */
export const skeinsFor = (metres: number, thread: Pick<ColorEntry, "brand">): number => (metres > 0 ? Math.ceil(metres / skeinMetres(thread) - 1e-9) : 0);
