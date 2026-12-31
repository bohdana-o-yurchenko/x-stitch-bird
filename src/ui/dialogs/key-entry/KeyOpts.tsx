"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx, motion, useGlide } from "../../kit";
import s from "./keyForm.module.css";

export interface KeyOpt<T> {
  id: T;
  /** What screen readers say, and the hint. */
  name: string;
  /** What is drawn: the stitch, the symbol, the colour. */
  face: ReactNode;
  /** A word after it (the chosen kind's). */
  word?: string;
  /** Said instead of the name in the hint. */
  hint?: string;
  /** Can't be chosen, and why: still reached and pointed at, so the reason is read. */
  locked?: string | null;
  /** Still chosen, but drawn faded: a symbol another entry has. */
  faded?: boolean;
  data?: Record<`data-${string}`, string>;
}

/** The key form's choices, each drawn as it will be; a ring goes to the chosen one. */
export function KeyOpts<T extends string | number>({ label, options, value, onPick, mode = "radio", className, optClass, testId, data }: {
  label: string;
  options: readonly KeyOpt<T>[];
  value: T;
  onPick: (id: T) => void;
  /** pressed: a row of symbols, each a Tab stop. */
  mode?: "radio" | "pressed";
  className?: string;
  optClass?: string;
  testId?: string;
  data?: Record<`data-${string}`, string>;
}) {
  const group = useRef<HTMLDivElement>(null);
  useGlide(group);
  const radio = mode === "radio";
  const chosen = options.findIndex((o) => o.id === value);
  const arrows = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>(":scope > button")];
    const i = all.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const next = all[(i + delta + all.length) % all.length];
    next?.focus();
    next?.click();
  };
  return (
    <div ref={group} className={cx(s.opts, motion.glide, className)} role={radio ? "radiogroup" : "group"} aria-label={label} data-testid={testId} onKeyDown={radio ? arrows : undefined} {...data}>
      {options.map((o, i) => {
        const on = i === chosen;
        return (
          <button key={o.id} type="button" role={radio ? "radio" : undefined} aria-checked={radio ? on : undefined} aria-pressed={radio ? undefined : on}
            tabIndex={!radio || on || (chosen < 0 && i === 0) ? 0 : -1} aria-label={o.word && o.word === o.name ? undefined : o.name} title={o.locked ?? o.hint ?? o.name}
            aria-disabled={!!o.locked || undefined} className={cx(s.opt, motion.tint, o.faded && s.faded, optClass)} onClick={() => !o.locked && onPick(o.id)} {...o.data}>
            {o.face}
            {o.word && <span className={s.word}>{o.word}</span>}
          </button>
        );
      })}
    </div>
  );
}
