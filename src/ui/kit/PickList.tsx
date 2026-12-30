"use client";

import { useId, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from "react";
import { Bird } from "./Bird";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { MatchMeter } from "./MatchMeter";
import { SearchField } from "./TextField";

import s from "./pick.module.css";

/** A thing to choose: its sample or its picture, its name, what is good to know about it. */
export interface PickRow {
  id: string;
  /** A `Swatch` (md; a fabric's: `row`). */
  sample?: ReactNode;
  /** A picture's address (a design). */
  picture?: string;
  /** What it is called, bold ("DMC 321"), and more words after it. */
  code: string;
  title?: string;
  /** A quiet line under it. */
  sub?: string;
  /** How close it is to the colour it is compared with, and that in words. */
  level?: 1 | 2 | 3 | "chart";
  levelLabel?: string;
  /** At the end: how much of it there is. `strong`: there is some. */
  note?: string;
  strong?: boolean;
  /** Buttons over its end while it is pointed at or chosen (edit, duplicate). */
  tools?: ReactNode;
  testId?: string;
  data?: Record<`data-${string}`, string | number | boolean | undefined>;
}

/**
 * Choosing one of many: colours, fabrics, designs. A list of rows, the chosen one tinted; ↑ ↓ Home End move, Enter or a click
 * picks. menu: in what floats · plain: in a dialog or a sheet · match: close colours in the material panel, where nothing is chosen.
 * `search`: its own search box; ↓ goes from it to the rows. `create`: a last row that adds what was typed. A long list is drawn in
 * part by the caller (`useWindowed`): `list` takes its ref and its padding, the rows are of one height
 * then, and it scrolls in itself (`className`: how high).
 */
export function PickList({ label, rows, chosen, onPick, onOpen, follow, look = "plain", size = "md", columns, toolsShown, search, create, none, noneArt = "noMatch", list, className, testId }: {
  label: string;
  rows: readonly PickRow[];
  chosen?: string | null;
  onPick: (id: string, e: MouseEvent<HTMLElement>) => void;
  /** A double click: picked and taken at once. */
  onOpen?: (id: string) => void;
  /** The arrows choose as they move (a choice confirmed with a button after). */
  follow?: boolean;
  look?: "menu" | "plain" | "match";
  /** sm: the editor's side panel · lg: touch. */
  size?: "sm" | "md" | "lg";
  /** The codes in a column of their own, a thin line between the rows: a long catalogue (the key form). */
  columns?: boolean;
  /** The rows' buttons are there all the time, not only under the pointer (taking a brand out). */
  toolsShown?: boolean;
  search?: { label: string; clearLabel: string; value: string; onChange: (v: string) => void; testId?: string };
  create?: { label: string; onPick: () => void };
  /** Said when there are no rows. */
  none?: ReactNode;
  /** "empty": there is nothing in it yet (a brand with no colours), not a search without a result. */
  noneArt?: "noMatch" | "empty";
  list?: { ref: Ref<HTMLDivElement>; style?: CSSProperties };
  className?: string;
  testId?: string;
}) {
  const id = useId();
  const metered = look === "plain" && rows.some((r) => r.level);
  const stop = rows.some((r) => r.id === chosen) ? chosen : rows[0]?.id;
  const rowsOf = (el: Element) => [...el.querySelectorAll<HTMLElement>("[role=option]")];
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = rowsOf(e.currentTarget), at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault();
    all[to]?.focus();
    all[to]?.scrollIntoView({ block: "nearest" });
    if (follow) all[to]?.click();
  };
  return (
    <div className={cx(s[look], size !== "md" && s[size], metered && s.metered, columns && s.columns, toolsShown && s.toolsShown, list && s.oneHeight, className)}>
      {search && (
        <div className={s.search} onKeyDown={(e) => {
          if (e.key !== "ArrowDown") return;
          e.preventDefault();
          document.getElementById(id)?.querySelector<HTMLElement>("[role=option]")?.focus();
        }}>
          <SearchField {...search} size={size === "lg" ? "lg" : undefined} />
        </div>
      )}
      <div id={id} ref={list?.ref} style={list?.style} role="listbox" aria-label={label} data-testid={testId} onKeyDown={move}>
        {rows.map((r) => {
          // touch: the amount goes under the name, the meter keeps the end
          const under = size === "lg" && look === "plain" && r.level && r.note ? r.note : undefined;
          const sub = r.sub ?? under, on = r.id === chosen;
          return (
            <div key={r.id} role="presentation" className={s.place}>
              <button type="button" role="option" aria-selected={on} tabIndex={r.id === stop ? 0 : -1} className={cx(s.row, on && s.on, !!sub && s.two)} onClick={(e) => onPick(r.id, e)} onDoubleClick={onOpen && (() => onOpen(r.id))} data-testid={r.testId} {...r.data}>
                {r.sample}
                {/* eslint-disable-next-line @next/next/no-img-element -- a small picture made in the browser */}
                {r.picture && <img src={r.picture} alt="" className={s.picture} />}
                <PickWords code={r.code} title={r.title} sub={sub} strong={!!under && r.strong} />
                {r.level && <span className={s.level}><MatchMeter level={r.level} label={r.levelLabel ?? ""} /></span>}
                {r.note && !under && <span className={cx(s.note, r.strong && s.strong)}>{r.note}</span>}
                {on && !r.note && !r.level && <Icon name="check" className={s.tick} />}
              </button>
              {r.tools && <span className={s.tools}>{r.tools}</span>}
            </div>
          );
        })}
      </div>
      {!rows.length && !create && none && <div className={s.none}><Bird size="sm" kind={noneArt} /><div>{none}</div></div>}
      {create && <button type="button" className={cx(s.row, s.create)} onClick={create.onPick}><Icon name="plus" /><span className={s.words}>{create.label}</span></button>}
    </div>
  );
}

function PickWords({ code, title, sub, strong }: { code: string; title?: string; sub?: string; strong?: boolean }) {
  return (
    <span className={s.words} title={[code, title].filter(Boolean).join(" ")}>
      <span><b>{code}</b>{title && <> <span>{title}</span></>}</span>
      {sub && <small className={cx(strong && s.strong)}>{sub}</small>}
    </span>
  );
}

/** The list's own height under a field at most: about eight rows, then it scrolls. */
export const PICK_MAX = 264;
export const pickStyles = s;
