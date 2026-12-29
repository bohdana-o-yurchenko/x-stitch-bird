"use client";

import type { ReactNode } from "react";
import type { PaletteSlot } from "@/core/pattern/palette";
import { cx, Roll } from "../kit";
import { KeyIcon } from "./KeyIcon";
import s from "./keyRow.module.css";

/** "DMC 3846": a narrow row cuts the brand, never the number. */
function codeParts(title: string): [string, string] {
  const at = title.split(" + ")[0]!.lastIndexOf(" ") + 1;
  return [title.slice(0, at), title.slice(at)];
}

/**
 * An entry of the key: its sample as it looks on the chart, its code and number key, its name and strands, how much of it
 * there is. A button to choose it (twice: `onOpen`); `actions` take the place of the count while the row is pointed at or
 * reached by the keyboard. `optionId`: a line of a listbox that has the keyboard itself.
 */
export function KeyRow({ slot, icon, title, sub, on, idle, count, unit, parts, nth, hint, actions, optionId, onPick, onOpen, entry, moveAs }: {
  slot?: PaletteSlot;
  /** Its sample where no design is open (the parts page); else `slot`'s. */
  icon?: ReactNode;
  title: string;
  /** "Red · 2 strands". */
  sub: string;
  on: boolean;
  /** Chosen, but the tool doesn't draw with it. */
  idle?: boolean;
  /** How many of it, "—" for none; `unit` is only said. */
  count?: string;
  unit?: string;
  /** Under the count: parts of a cross. */
  parts?: string;
  /** Its number key, 1–9. */
  nth?: number;
  hint?: string;
  actions?: ReactNode;
  optionId?: string;
  onPick: () => void;
  onOpen?: () => void;
  /** Its place in the key, as `data-entry`. */
  entry?: number;
  /** In a list whose rows go to their places (`Moving`): its name there. */
  moveAs?: string;
}) {
  const [brand, number] = codeParts(title), [name, ...rest] = sub.split(" · ");
  const key = nth && nth < 10 ? String(nth) : undefined;
  const inside = (
    <>
      {icon ?? (slot && <KeyIcon slot={slot} size={36} />)}
      <span className={s.words} data-testid="key-entry-text">
        <span className={s.code}>
          {brand && <span className={s.cut}>{brand}</span>}
          <span className={cx(s.number, !!brand && s.after)}>{number}</span>
          {key && <kbd className={s.key} aria-hidden>{key}</kbd>}
        </span>
        <span className={s.name}><span className={s.cut}>{name}{rest.length > 0 && ","}</span>{rest.length > 0 && <span className={s.rest}>{rest.join(", ")}</span>}</span>
      </span>
      {count !== undefined && <span className={s.count}><Roll text={count} />{unit && <span className={s.said}> {unit}</span>}{parts && <small>{parts}</small>}</span>}
    </>
  );
  const look = cx(s.row, on && s.on, idle && s.idle, !!actions && s.has);
  if (optionId) return <div id={optionId} role="option" aria-selected={on} className={cx(look, s.main)} title={hint} onClick={onPick} onDoubleClick={onOpen} data-entry={entry}>{inside}</div>;
  return (
    <div className={look} data-entry={entry} data-move={moveAs}>
      <button type="button" className={s.main} aria-pressed={on} aria-keyshortcuts={key} title={hint} onClick={onPick} onDoubleClick={onOpen}>{inside}</button>
      {actions && <span className={s.actions} data-testid="key-entry-actions">{actions}</span>}
    </div>
  );
}
