"use client";

import type { ReactNode, SelectHTMLAttributes } from "react";
import { cx } from "./cx";
import { frameClass, useFieldIds, type ControlSize } from "./control";
import { Icon } from "./Icon";
import s from "./field.module.css";

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

type Base = Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value" | "size" | "children"> & {
  /** sm: a dense row · md · lg: touch */
  size?: ControlSize;
  /** The name screen readers say when no `Field` holds it. */
  label?: string;
  error?: boolean;
  testId?: string;
};

/**
 * The one dropdown (B64): a native <select> in the frame of every field — the phone's own picker, the keyboard as usual.
 * With `options` the value keeps its type (a number stays a number); with <option> children it is a string.
 */
export function Select<T extends string | number>(props: Base & { options: readonly SelectOption<T>[]; value: T; onChange: (value: T) => void; children?: never }): ReactNode;
export function Select(props: Base & { children: ReactNode; value: string | number; onChange: (value: string) => void; options?: never }): ReactNode;
export function Select<T extends string | number>({ size, label, id, error, testId, className, style, options, value, onChange, children, ...rest }: Base & { options?: readonly SelectOption<T>[]; value: T | string | number; onChange: (value: never) => void; children?: ReactNode }) {
  const ids = useFieldIds({ id, error });
  return (
    <span className={cx(frameClass(size), s.wrap, s.select, className)} style={style}>
      <select
        aria-label={label}
        data-testid={testId}
        value={String(value)}
        onChange={(e) => (onChange as (v: unknown) => void)(options ? options.find((o) => String(o.value) === e.target.value)!.value : e.target.value)}
        {...ids}
        {...rest}
      >
        {options
          ? options.map((o) => (
              <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
                {o.label}
              </option>
            ))
          : children}
      </select>
      <Icon name="down" size="sm" />
    </span>
  );
}
