"use client";

import type { InputHTMLAttributes, Ref } from "react";
import { frameClass, pressFrame, useFieldIds, type ControlSize } from "./control";
import { cx } from "./cx";
import s from "./field.module.css";

/**
 * A number to type (decimal keyboard on a phone, ↑ ↓ change it), `unit` at its end inside the frame. `onChange` gets the
 * text as typed — the caller decides when it's a number in range (an empty field may mean "the default").
 */
export function NumberField({ value, onChange, unit, size, label, id, error, testId, className, style, ref, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "size"> & {
  value: number | string;
  onChange: (text: string) => void;
  unit?: string;
  size?: ControlSize;
  /** The name screen readers say, when no `Field` holds it. */
  label?: string;
  error?: boolean;
  testId?: string;
  ref?: Ref<HTMLInputElement>;
}) {
  const ids = useFieldIds({ id, error });
  const input = (
    <input
      ref={ref}
      type="number"
      inputMode="decimal"
      className={unit ? undefined : cx(frameClass(size), className)}
      style={unit ? undefined : style}
      aria-label={label}
      data-testid={testId}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...ids}
      {...rest}
    />
  );
  if (!unit) return input;
  return (
    <span className={cx(frameClass(size), s.wrap, className)} style={style} onMouseDown={pressFrame}>
      {input}
      <span className={s.unit}>{unit}</span>
    </span>
  );
}
