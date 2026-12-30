"use client";

import { useState } from "react";
import { cx } from "./cx";
import { useDevice } from "./device";
import { formatNumber } from "./format";
import { useHoldRepeat } from "./gesture";
import { IconButton } from "./IconButton";
import s from "./stepper.module.css";

/**
 * A field with − and + in it: skeins, packs, today's crosses. A press asks for a step (`onStep(±step)`, less when a limit is
 * nearer: − is off at the least); the page does it. With `onValue` the number is also typed: said on Enter or leaving, an
 * emptied field is the least (or `onEmpty`), Escape drops it. The number keeps its width, so − and + don't move as it grows. On touch − and +
 * held go on by themselves, faster and faster.
 */
export function Stepper({ value, onStep, onValue, onEmpty, step = 1, min = 0, max = Infinity, unit, labels, label, locale = "en", disabled, error, size = "md", big, wide, centred, className, testId, fieldTestId = testId && `${testId}-value` }: {
  value: number;
  onStep: (delta: number) => void;
  onValue?: (v: number) => void;
  /** The field was emptied: the caller puts back its default. Without it: the least. */
  onEmpty?: () => void;
  step?: number;
  min?: number;
  max?: number;
  /** After the number ("m", "skeins"). */
  unit?: string;
  /** The buttons' names for screen readers. */
  labels: { dec: string; inc: string };
  /** What it counts: the group's name and the number's. */
  label: string;
  /** The page's language: the number written in it ("1 250" / "1,250"). */
  locale?: string;
  disabled?: boolean;
  error?: boolean;
  /** sm 30: a dense row · md 34 · lg 48: a thumb's. */
  size?: "sm" | "md" | "lg";
  /** The one number of a phone's sheet: 52 high, as wide as its place. */
  big?: boolean;
  /** As wide as its place. */
  wide?: boolean;
  /** With `wide` and a short `unit`: the number and its unit meet in the middle (a setting's line in a side panel). */
  centred?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
  fieldTestId?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    if (!draft.trim() && onEmpty) return onEmpty();
    const v = draft.trim() ? Number(draft.replace(",", ".")) : min;
    if (Number.isFinite(v) && v !== value) onValue?.(Math.min(max, Math.max(min, v)));
  };
  const move = (to: number) => onStep(Math.min(max, Math.max(min, to)) - value);
  const touch = useDevice() !== "laptop";
  /** One more while it is held; false: it is at its end. */
  const goOn = (by: number) => {
    if (disabled || (by < 0 ? value <= min : value >= max)) return false;
    move(value + by);
    return true;
  };
  const lessHeld = useHoldRepeat(touch ? () => goOn(-step) : null), moreHeld = useHoldRepeat(touch ? () => goOn(step) : null);
  const sign = big ? "lg" : size;
  return (
    <div className={cx(s.stepper, big ? s.big : size !== "md" && s[size], wide && s.wide, centred && s.centred, disabled && s.off, error && s.error, className)} role="group" aria-label={label} data-testid={testId}>
      <IconButton icon="minus" size={sign} label={labels.dec} className={s.sign} disabled={disabled || value <= min} onClick={() => move(value - step)} testId={testId && `${testId}-dec`} {...lessHeld} />
      {onValue ? (
        <input className={s.value} inputMode="decimal" aria-label={label} aria-invalid={error || undefined} disabled={disabled} data-testid={fieldTestId}
          value={draft ?? formatNumber(value, locale)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onFocus={(e) => {
            // as it is typed: not grouped, so "1,250" is never read as one and a quarter
            setDraft(String(value));
            const el = e.currentTarget;
            // after the press has put its caret; not when something is typed already
            requestAnimationFrame(() => document.activeElement === el && el.value === String(value) && el.select());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === "Escape" && draft !== null) {
              e.stopPropagation();
              setDraft(null);
            }
          }} />
      ) : <output className={s.value} aria-live="polite">{formatNumber(value, locale)}</output>}
      {unit && <span className={s.unit}>{unit}</span>}
      <IconButton icon="plus" size={sign} label={labels.inc} className={s.sign} disabled={disabled || value >= max} onClick={() => move(value + step)} testId={testId && `${testId}-inc`} {...moreHeld} />
    </div>
  );
}
