"use client";

import { useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { cx } from "./cx";
import s from "./stepper.module.css";
import { formatNumber } from "./format";

/**
 * A big − / + around a number (mobile plan 2.4): skeins, packs, today's crosses — one-handed, while stitching. It says
 * what a tap asks (`onStep(±step)`); the page does it (a change with its toast and Undo). The number keeps its width
 * (`tabular-nums`), so the buttons don't move as it grows.
 */
export function Stepper({ value, onStep, step = 1, min = 0, max, unit, labels, label, locale = "en", disabled, className, testId, clamp, onValue, size = "md", look = "plain", fieldTestId }: {
  value: number;
  onStep: (delta: number) => void;
  step?: number;
  min?: number;
  max?: number;
  /** After the number ("m", "skeins"). */
  unit?: string;
  /** The buttons' names for screen readers (`value`: the typed number's, boxed). */
  labels: { dec: string; inc: string; value?: string };
  /** What it counts, for the group. */
  label: string;
  /** The page's language: the number written in it ("1 250" / "1,250"). */
  locale?: string;
  disabled?: boolean;
  className?: string;
  testId?: string;
  /** A step past `min` / `max` is allowed (the caller clamps): off only at the very end. */
  clamp?: boolean;
  /** The number can be typed: said on Enter or leaving. */
  onValue?: (v: number) => void;
  /** sm: in a dense row. md: a thumb's. */
  size?: "sm" | "md";
  /**
   * boxed: a number to type in one frame with its − / +, the unit after them (needs `onValue`). Empty at zero, and an
   * emptied field says zero; the number as typed, not grouped. `testId` is the frame's.
   */
  look?: "plain" | "boxed";
  /** The typed field's test id, boxed. */
  fieldTestId?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const v = Number(draft.replace(",", ".").trim());
    if ((draft.trim() || look === "boxed") && Number.isFinite(v)) onValue?.(v);
  };
  const off = { dec: disabled || (clamp ? value <= min : value - step < min), inc: disabled || (max !== undefined && (clamp ? value >= max : value + step > max)) };
  /** Typing: the field holds the draft until Enter or leaving; Escape drops it. */
  const typed = (shown: string, whole: string) => ({
    value: draft ?? shown,
    onChange: (e: ChangeEvent<HTMLInputElement>) => setDraft(e.target.value),
    onBlur: commit,
    onFocus: (e: FocusEvent<HTMLInputElement>) => {
      setDraft(whole);
      const el = e.currentTarget;
      requestAnimationFrame(() => document.activeElement === el && el.select());
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.currentTarget.blur();
      } else if (e.key === "Escape") setDraft(null);
    },
  });
  if (look === "boxed") {
    const whole = value ? String(value) : "";
    return (
      <span className={cx(s.boxed, className)} data-testid={testId}>
        <button type="button" className={s.step} disabled={off.dec} onClick={() => onStep(-step)} aria-label={labels.dec}>−</button>
        <input className={s.n} placeholder="0" inputMode="decimal" disabled={disabled} aria-label={labels.value} data-testid={fieldTestId} {...typed(whole, whole)} />
        <button type="button" className={s.step} disabled={off.inc} onClick={() => onStep(step)} aria-label={labels.inc}>+</button>
        <span className={s.unit}>{unit}</span>
      </span>
    );
  }
  return (
    <div className={cx(s.stepper, size === "sm" && s.sm, className)} role="group" aria-label={label} data-testid={testId}>
      <button type="button" className={s.btn} aria-label={labels.dec} disabled={off.dec} onClick={() => onStep(-step)} data-testid={testId && `${testId}-dec`}>−</button>
      {onValue ? (
        <span className={s.value}>
          <input className={s.input} inputMode="decimal" aria-label={label} disabled={disabled} data-testid={testId && `${testId}-value`} {...typed(formatNumber(value, locale), String(value))} />
          {unit && <small>{unit}</small>}
        </span>
      ) : <output className={s.value} aria-live="polite">{formatNumber(value, locale)}{unit && <small>{unit}</small>}</output>}
      <button type="button" className={s.btn} aria-label={labels.inc} disabled={off.inc} onClick={() => onStep(step)} data-testid={testId && `${testId}-inc`}>+</button>
    </div>
  );
}
