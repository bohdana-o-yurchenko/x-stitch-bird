import type { ReactNode } from "react";
import { cx } from "./widgets";
import s from "./colourCell.module.css";

/** A colour in a table: its swatch, its code, its name, a note under them — the same in every table of materials. */
export function ColourCell({ hex, label, name, note, round, title, large }: { hex: string; label: string; name?: string; note?: ReactNode; round?: boolean; title?: string; /** A list's row (Ordering): a bigger swatch. */ large?: boolean }) {
  return (
    <span className={s.item} title={title || [label, name].filter(Boolean).join(" · ")}>
      <span className={cx(s.swatch, round && s.round, large && s.large)} style={{ background: hex }} aria-hidden />
      <span className={s.label}>
        <span className={s.codeLine}><span>{label}</span>{name && <small className={s.name}>{name}</small>}</span>
        {note && <small className={s.note}>{note}</small>}
      </span>
    </span>
  );
}
