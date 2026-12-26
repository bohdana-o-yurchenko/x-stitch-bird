import type { ReactNode } from "react";
import { Swatch } from "../kit";
import { CopyCode } from "./MaterialPanel";
import s from "./colourCell.module.css";

/** A colour in a table: its swatch, its code, its name, a note under them — the same in every table of materials. */
export function ColourCell({ hex, label, copy, name, note, round, title, large, stacked }: { hex: string; label: string; /** What a press on the code copies ("DMC 310"): where one orders from it. */ copy?: string; name?: string; note?: ReactNode; round?: boolean; title?: string; /** A list's row (Ordering): a bigger swatch. */ large?: boolean; /** The name on its own line under the code (a project's materials), as the stash's rows. */ stacked?: boolean }) {
  return (
    <span className={s.item} title={title || [label, name].filter(Boolean).join(" · ")}>
      <Swatch size={large ? "row" : "sm"} hex={hex} round={round} className={large && s.large} />
      <span className={s.label}>
        <span className={s.codeLine}><span>{copy ? <CopyCode text={copy} show={label} /> : label}</span>{name && !stacked && <small className={s.name}>{name}</small>}</span>
        {name && stacked && <small className={s.name}>{name}</small>}
        {note && <small className={s.note}>{note}</small>}
      </span>
    </span>
  );
}
