import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";
import s from "./button.module.css";

export type ButtonVariant = "default" | "primary" | "ghost" | "danger" | "dangerText" | "soft";
export type ButtonSize = "sm" | "md" | "lg";

/**
 * The look of a button, for what isn't a <button> but must look like one: a link (`<Link className={buttonClass()}>`)
 * or a file picker's <label>.
 */
export function buttonClass({ variant = "default", size = "md", on }: { variant?: ButtonVariant; size?: ButtonSize; on?: boolean } = {}) {
  return cx(s.btn, variant !== "default" && s[variant], size !== "md" && s[size], on && s.on);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** A slow action runs: a spinner before the label, the button waits. */
  busy?: boolean;
  /** Pressed (a toggle): drawn "on", `aria-pressed` set. */
  pressed?: boolean;
  testId?: string;
  children?: ReactNode;
}

/** The one button: default, primary, ghost, danger (confirms a delete), dangerText (red text), soft (tinted: something arrived); sm, md, or lg (a touch target). */
export function Button({ ref, variant, size, busy, pressed, testId, className, type = "button", disabled, children, ...rest }: ButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(buttonClass({ variant, size, on: pressed }), busy && s.busy, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      aria-pressed={pressed}
      data-testid={testId}
      {...rest}
    >
      {busy && <Spinner size="xs" />}
      {children}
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
