import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "./cx";
import { GoogleSign } from "./GoogleSign";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Spinner";
import f from "./field.module.css";
import s from "./button.module.css";

/**
 * soft: every button that isn't the main one · primary: filled, one in a place · danger: filled red, the last button of a
 * dialog that deletes · dangerText: red words, a delete that asks first · good, bad: the two answers of the app check
 * (`pressed`: the one given) · outline: an edge only, adding one more beside things of its kind · bare: without a shape, only for a menu's name with a caret in a bar ·
 * field: a dropdown's frame, for a list that `Select` can't show (a tree); with `caret`, its words cut.
 */
export type ButtonVariant = "soft" | "primary" | "danger" | "dangerText" | "good" | "bad" | "outline" | "bare" | "field";
/** sm 30: dense places · md 34 · lg 48: a touch target. */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * The look of a button, for what isn't a <button> but must look like one: a link (`<Link className={buttonClass()}>`)
 * or a menu's button.
 */
export function buttonClass({ variant = "soft", size = "md", wide }: { variant?: ButtonVariant; size?: ButtonSize; wide?: boolean } = {}) {
  if (variant === "field") return cx(f.frame, size !== "md" && f[size], s.field, wide && s.wide);
  return cx(s.btn, variant !== "soft" && s[variant], size !== "md" && s[size], wide && s.wide);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** The action's own sign, before the words; none on a dialog's answers and on choices. */
  icon?: IconName | "google";
  /** It opens a list: ⌄ after the words. */
  caret?: boolean;
  /** As wide as its place. */
  wide?: boolean;
  /** Closer round its words: a pair, a row of a list. */
  tight?: boolean;
  /** A slow action runs: a spinner in place of the words, the width stays, the button waits. */
  busy?: boolean;
  /** Pressed (a toggle): drawn "on", `aria-pressed` set. */
  pressed?: boolean;
  testId?: string;
  children?: ReactNode;
}

/** The one button: always a soft shape with words, never words alone. */
export function Button({ ref, variant, size, icon, caret, wide, tight, busy, pressed, testId, className, type = "button", disabled, children, ...rest }: ButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(buttonClass({ variant, size, wide }), busy && s.busy, tight && !wide && s.tight, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      aria-pressed={pressed}
      data-testid={testId}
      {...rest}
    >
      <span className={s.label}>
        {icon === "google" ? <GoogleSign /> : icon && <Icon name={icon} />}
        {children}
        {caret && <Icon name="down" size="sm" />}
      </span>
      {busy && <span className={s.wait}><Spinner size="sm" /></span>}
    </button>
  );
}
