import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import s from "./field.module.css";

type Base = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "checked" | "size"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The words beside it (none: give `aria-label`). */
  children?: ReactNode;
  /** A second, muted line. */
  hint?: ReactNode;
  /** On the <label> (the whole line). */
  className?: string;
  /** On the <input>. */
  testId?: string;
  /** On the <label>. */
  labelTestId?: string;
  /** lg: the whole line is a touch target. */
  size?: "md" | "lg";
};

function body(children: ReactNode, hint: ReactNode, textClass: string | undefined) {
  if (!hint) return children;
  return (
    <span className={textClass}>
      {children}
      <small>{hint}</small>
    </span>
  );
}

/** The one checkbox: a box and its words. */
export function Checkbox({ checked, onChange, children, hint, size, className, testId, labelTestId, ...rest }: Base) {
  return (
    <label className={cx(s.check, size === "lg" && s.lg, className)} data-testid={labelTestId}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} data-testid={testId} {...rest} />
      {body(children, hint, s.checkText)}
    </label>
  );
}

/**
 * The one on / off switch: for a setting that takes effect at once (a checkbox is for a choice confirmed later).
 * `count`: a muted number at the end of the line (the filters in the brands' column).
 */
export function Switch({ checked, onChange, children, hint, count, size = "md", className, testId, labelTestId, ...rest }: Omit<Base, "size"> & { count?: ReactNode; size?: "sm" | "md" | "lg" }) {
  return (
    <label className={cx(s.switch, size !== "md" && s[size], className)} data-testid={labelTestId}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} data-testid={testId} {...rest} />
      {children !== undefined && <span className={count !== undefined ? s.switchText : undefined}>{body(children, hint, s.checkText)}</span>}
      {count !== undefined && <small>{count}</small>}
    </label>
  );
}

/** One of a column of choices with their words (a radio button), for a few long options; short ones are a ButtonGroup. */
export function Radio({ checked, onChange, children, hint, size, className, testId, labelTestId, ...rest }: Omit<Base, "onChange"> & { onChange: () => void }) {
  return (
    <label className={cx(s.check, size === "lg" && s.lg, className)} data-testid={labelTestId}>
      <input type="radio" checked={checked} onChange={onChange} data-testid={testId} {...rest} />
      {body(children, hint, s.checkText)}
    </label>
  );
}
