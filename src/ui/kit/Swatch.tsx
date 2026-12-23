import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./swatch.module.css";

/** The sizes in use (px): 12 a table's cell, 36 a list's row, 26 a key entry, the others pickers and panels. */
export type SwatchSize = 12 | 22 | 24 | 26 | 28 | 36 | 40;

/** The hatching of a colour that isn't known, for a sample drawn elsewhere (a panel's wide one, a list's card). */
export const unknownSwatchClass = s.unknown;

/** A colour's sample: `hex` (any CSS background), round for a bead, hatched when the colour isn't known. */
export function Swatch({ hex, size, round, unknown, className, children }: {
  hex?: string;
  size: SwatchSize;
  round?: boolean;
  unknown?: boolean;
  /** Layout only. */
  className?: string | false;
  /** What's drawn inside it (a blend's mix). */
  children?: ReactNode;
}) {
  return (
    // hatched: the colour alone, else the shorthand would take the hatching away
    <span className={cx(s.swatch, s[`s${size}`], round && s.round, unknown && s.unknown, className)} style={unknown ? { backgroundColor: hex } : { background: hex }} aria-hidden>
      {children}
    </span>
  );
}
