"use client";

import { useState } from "react";
import { cx } from "./cx";
import s from "./stepper.module.css";
import { formatNumber } from "./format";

/**
 * A big − / + around a number (mobile plan 2.4): skeins, packs, today's crosses — one-handed, while stitching. It says
 * what a tap asks (`onStep(±step)`); the page does it (a change with its toast and Undo). The number keeps its width
 * (`tabular-nums`), so the buttons don't move as it grows.
 */
export function Stepper({ value, onStep, step = 1, min = 0, max, unit, labels, label, locale = "en", disabled, className, testId, clamp, onValue, size = "md" }: {
  value: number;
  onStep: (delta: number) => void;
  step?: number;
  min?: number;
  max?: number;
  /** After the number ("m", "skeins"). */
  unit?: string;
  /** The buttons' names for screen readers. */
  labels: { dec: string; inc: string };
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
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const v = Number(draft.replace(",", ".").trim());
    if (draft.trim() && Number.isFinite(v)) onValue?.(v);
  };
  return (
    <div className={cx(s.stepper, size === "sm" && s.sm, className)} role="group" aria-label={label} data-testid={testId}>
      <button type="button" className={s.btn} aria-label={labels.dec} disabled={disabled || (clamp ? value <= min : value - step < min)} onClick={() => onStep(-step)} data-testid={testId && `${testId}-dec`}>−</button>
      {onValue ? (
        <span className={s.value}>
          <input className={s.input} inputMode="decimal" aria-label={label} disabled={disabled} value={draft ?? formatNumber(value, locale)}
            data-testid={testId && `${testId}-value`} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onFocus={(e) => {
              setDraft(String(value));
              const el = e.currentTarget;
              requestAnimationFrame(() => document.activeElement === el && el.select());
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              } else if (e.key === "Escape") setDraft(null);
            }} />
          {unit && <small>{unit}</small>}
        </span>
      ) : <output className={s.value} aria-live="polite">{formatNumber(value, locale)}{unit && <small>{unit}</small>}</output>}
      <button type="button" className={s.btn} aria-label={labels.inc} disabled={disabled || (max !== undefined && (clamp ? value >= max : value + step > max))} onClick={() => onStep(step)} data-testid={testId && `${testId}-inc`}>+</button>
    </div>
  );
}
