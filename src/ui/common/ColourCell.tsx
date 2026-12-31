import type { ReactNode } from "react";
import { Swatch } from "../kit";
import { CopyCode } from "./CopyCode";
import s from "./colourCell.module.css";

/** A colour's words beside its sample: the code in bold, the name small under it, then a note. In a row of a table on its own; `ColourCell` puts the sample before it. */
export function ColourWords({ label, copy, mark, name, note }: { label: string; /** What a press on the code copies ("DMC 310"): where one orders from it. */ copy?: string; /** Beside the code (`NoteSign`). */ mark?: ReactNode; name?: string; note?: ReactNode }) {
  return (
    <span className={s.words}>
      <span><b>{copy ? <CopyCode text={copy} show={label} sign="row" past={!!mark} /> : label}</b>{mark && <> {mark}</>}</span>
      {name && <small>{name}</small>}
      {note && <small>{note}</small>}
    </span>
  );
}

/** A colour with its sample: the same in every form and list of materials. `size` lg: the one that is chosen. */
export function ColourCell({ hex, round, size = "md", title, ...words }: { hex: string; round?: boolean; size?: "md" | "lg"; title?: string } & Parameters<typeof ColourWords>[0]) {
  return (
    <span className={s.cell} title={title}>
      <Swatch size={size} hex={hex} round={round} />
      <ColourWords {...words} />
    </span>
  );
}
