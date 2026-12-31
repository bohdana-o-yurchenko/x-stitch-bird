import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import s from "./check.module.css";

/**
 * A box, a circle or a switch with its words; the whole line is pressed. `kind`: check: one of its own, or several of a list ·
 * radio: one of a few long ones (short ones are `Tabs`) · switch: a setting that takes effect at once.
 */
export function Check({ kind = "check", checked, onChange, children, hint, count, picture, tile, error, size = "md", className, testId, labelTestId, disabled, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "checked" | "size"> & {
  kind?: "check" | "radio" | "switch";
  checked: boolean;
  /** A radio only says it was chosen. */
  onChange: (checked: boolean) => void;
  /** The words beside it (none: give `aria-label`). */
  children?: ReactNode;
  /** A second, muted line; readable also when the choice is off (it may say why). */
  hint?: ReactNode;
  /** How many there are, at the end of the line: it takes the whole width. */
  count?: ReactNode;
  /** A small picture of what it gives, before the words. */
  picture?: ReactNode;
  /** A choice of a few as tiles: on a soft ground, the chosen one tinted. */
  tile?: boolean;
  error?: boolean;
  /** lg 48: a touch target. */
  size?: "md" | "lg";
  /** On the line; layout only. */
  className?: string;
  /** On the <input>. */
  testId?: string;
  /** On the line. */
  labelTestId?: string;
}) {
  return (
    <label className={cx(s.check, size === "lg" && s.lg, !!(tile || count !== undefined) && s.wide, !!hint && s.two, tile && s.tile, className)} data-testid={labelTestId}>
      <input type={kind === "radio" ? "radio" : "checkbox"} role={kind === "switch" ? "switch" : undefined} checked={checked} disabled={disabled} aria-invalid={error || undefined}
        onChange={(e) => onChange(e.target.checked)} data-testid={testId} {...rest} />
      {kind === "switch" ? <span className={s.switch}><i /></span> : <span className={cx(s.box, kind === "radio" && s.radio)}>{kind === "check" && <Icon name="check" size="sm" />}</span>}
      {picture}
      {(children !== undefined || hint) && <span className={s.text}>{children}{hint && <small>{hint}</small>}</span>}
      {count !== undefined && <small className={s.count}>{count}</small>}
    </label>
  );
}
