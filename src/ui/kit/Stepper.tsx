import { cx } from "./cx";
import s from "./stepper.module.css";
import { formatNumber } from "./format";

/**
 * A big − / + around a number (mobile plan 2.4): skeins, packs, today's crosses — one-handed, while stitching. It says
 * what a tap asks (`onStep(±step)`); the page does it (a change with its toast and Undo). The number keeps its width
 * (`tabular-nums`), so the buttons don't move as it grows.
 */
export function Stepper({ value, onStep, step = 1, min = 0, max, unit, labels, label, locale = "en", disabled, className, testId }: {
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
}) {
  return (
    <div className={cx(s.stepper, className)} role="group" aria-label={label} data-testid={testId}>
      <button type="button" className={s.btn} aria-label={labels.dec} disabled={disabled || value - step < min} onClick={() => onStep(-step)} data-testid={testId && `${testId}-dec`}>−</button>
      <output className={s.value} aria-live="polite">{formatNumber(value, locale)}{unit && <small>{unit}</small>}</output>
      <button type="button" className={s.btn} aria-label={labels.inc} disabled={disabled || (max !== undefined && value + step > max)} onClick={() => onStep(step)} data-testid={testId && `${testId}-inc`}>+</button>
    </div>
  );
}
