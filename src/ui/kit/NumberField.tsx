import type { InputHTMLAttributes, Ref } from "react";
import { controlClass, type ControlSize } from "./control";
import { cx } from "./cx";
import s from "./field.module.css";

/**
 * The one number field (B64): a number input in the app's look (decimal keyboard on a phone), `unit` after it.
 * `onChange` gets the text as typed — the caller decides when it's a number in range (an empty field may mean "the
 * default").
 */
export function NumberField({ value, onChange, unit, size = "sm", label, testId, className, ref, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "size"> & {
  value: number | string;
  onChange: (text: string) => void;
  unit?: string;
  size?: ControlSize;
  /** The name screen readers say, when no <label> holds it. */
  label?: string;
  testId?: string;
  ref?: Ref<HTMLInputElement>;
}) {
  const input = (
    <input
      ref={ref}
      type="number"
      inputMode="decimal"
      className={cx(controlClass(size), !unit && className)}
      aria-label={label}
      data-testid={testId}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
  if (!unit) return input;
  return (
    <span className={cx(s.number, className)}>
      {input}
      <span className={s.unit}>{unit}</span>
    </span>
  );
}
