import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "./cx";
import { GoogleSign } from "./GoogleSign";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Spinner";
import s from "./button.module.css";

/**
 * soft: every button that isn't the main one · primary: filled, one in a place · danger: filled red, the last button of a
 * dialog that deletes · dangerText: red words, a delete that asks first · good, bad: the two answers of the app check
 * (`pressed`: the one given) · bare: without a shape, only for a menu's name with a caret in a bar.
 */
export type ButtonVariant = "soft" | "primary" | "danger" | "dangerText" | "good" | "bad" | "bare";
/** sm 30: dense places · md 34 · lg 48: a touch target. */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * The look of a button, for what isn't a <button> but must look like one: a link (`<Link className={buttonClass()}>`)
 * or a menu's button.
 */
export function buttonClass({ variant = "soft", size = "md", wide }: { variant?: ButtonVariant; size?: ButtonSize; wide?: boolean } = {}) {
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
  /** A slow action runs: a spinner in place of the words, the width stays, the button waits. */
  busy?: boolean;
  /** Pressed (a toggle): drawn "on", `aria-pressed` set. */
  pressed?: boolean;
  testId?: string;
  children?: ReactNode;
}

/** The one button: always a soft shape with words, never words alone. */
export function Button({ ref, variant, size, icon, caret, wide, busy, pressed, testId, className, type = "button", disabled, children, ...rest }: ButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(buttonClass({ variant, size, wide }), busy && s.busy, className)}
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
export type IconButtonKind = "icon" | "tool" | "pager" | "more" | "badge";

/** The look of an icon button, for a trigger rendered by something else (a Menu's button). */
export function iconButtonClass({ kind = "icon", tone, on }: { kind?: IconButtonKind; tone?: "danger" | "accent"; on?: boolean } = {}) {
  const toned = kind === "badge" ? (tone === "danger" ? s.badgeDanger : tone === "accent" && s.badgeAccent) : tone === "danger" && s.dangerIcon;
  return cx(s[kind], toned, on && s.on);
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** What it does: the tooltip and the name screen readers say. */
  label: string;
  /** icon: quiet square · tool: the editor's toolbar · pager: ‹ › between pages · more: ⋯ · badge: a round one, as a bar's pills (the sync status by the storage meter) */
  kind?: IconButtonKind;
  /** danger: red · accent (a badge only): coloured, as something to look at */
  tone?: "danger" | "accent";
  /** A badge only: a word after the icon (the round badge grows into a pill). Shown, so `label` should say it too. */
  word?: ReactNode;
  /** Pressed (a toolbar toggle): drawn "on", `aria-pressed` set. */
  pressed?: boolean;
  /** lg: a touch target (phones and tablets). */
  size?: "md" | "lg";
  testId?: string;
  children: ReactNode;
}

/** A button that shows only an icon or a sign; `label` names it. */
export function IconButton({ ref, label, kind, size, tone, word, pressed, testId, className, type = "button", title, children, ...rest }: IconButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button ref={ref} type={type} className={cx(iconButtonClass({ kind, tone, on: pressed }), size === "lg" && s.lgIcon, word != null && s.badgeWide, className)} title={title ?? label} aria-label={label} aria-pressed={pressed} data-testid={testId} {...rest}>
      {children}
      {word != null && <span className={s.badgeWord}>{word}</span>}
    </button>
  );
}
