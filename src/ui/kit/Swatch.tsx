import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./swatch.module.css";

/** sm 18: a table's cell, a chosen one · md 30: lists · lg 44: what is chosen · row: a row's tile, 40 × 32 (a bead 32), 42 on touch. */
export type SwatchSize = "sm" | "md" | "lg" | "row";

/** The hatching of a colour that isn't known, for a sample drawn elsewhere (a panel's wide one, a list's card). */
export const unknownSwatchClass = s.unknown;

/** A colour's sample, with a thin edge that shows round white and black: `hex` (any CSS background), round for a bead, `cloth` with the holes of a fabric, hatched when the colour isn't known. */
export function Swatch({ hex, size = "md", round, cloth, unknown, label, className, children }: {
  hex?: string;
  size?: SwatchSize;
  round?: boolean;
  cloth?: boolean;
  unknown?: boolean;
  /** Said by screen readers, where no words stand beside it. */
  label?: string;
  /** Layout only. */
  className?: string | false;
  /** What's drawn inside it (a blend's mix). */
  children?: ReactNode;
}) {
  return (
    <span className={cx(s.swatch, size !== "md" && s[size], round && s.round, cloth && s.cloth, unknown && s.unknown, className)}
      style={unknown || !hex ? undefined : cloth ? { backgroundColor: hex } : { background: hex }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children}
    </span>
  );
}
