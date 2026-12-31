import type { ButtonHTMLAttributes, Ref } from "react";
import type { ButtonSize } from "./Button";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Spinner";
import s from "./iconButton.module.css";

/**
 * plain: the sign in ink, no ground · quiet: a muted sign (✕ of a panel, a grip, the sync sign) · accent: a coloured sign
 * (the star) · danger: red · filled: the place's main action (＋ on touch) · soft: on the ground of a soft button.
 */
export type IconButtonVariant = "plain" | "quiet" | "accent" | "danger" | "filled" | "soft";

/** The look of an icon button, for what isn't one: a link, a Menu's button. Its sign is an `Icon`. */
export function iconButtonClass({ variant = "plain", size = "md" }: { variant?: IconButtonVariant; size?: ButtonSize } = {}) {
  return cx(s.button, variant !== "plain" && s[variant], size !== "md" && s[size]);
}

/**
 * For a row that is tinted as a whole, or one button in it: the icon buttons have no ground of their own there, only the
 * sign turns dark (one tint over another clashed).
 */
export const iconsInRowClass = s.inRow;

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children"> {
  /** What it does: the hint, and the name screen readers say. */
  label: string;
  icon: IconName;
  variant?: IconButtonVariant;
  /** sm 30: rows, panels · md 34 · lg 48: a touch target. */
  size?: ButtonSize;
  /** Pressed (a toggle): on the chosen tint, `aria-pressed` set; the star is filled instead. */
  pressed?: boolean;
  /** A slow action runs: a spinner in place of the sign, the button waits. */
  busy?: boolean;
  /** Something runs by itself (syncing): a spinner in place of the sign, the button works as ever. */
  turning?: boolean;
  testId?: string;
}

/** The one button that shows only a sign: a square; `label` names it. */
export function IconButton({ ref, label, icon, variant, size = "md", pressed, busy, turning, testId, className, type = "button", title, disabled, ...rest }: IconButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button ref={ref} type={type} className={cx(iconButtonClass({ variant, size }), busy && s.busy, className)} title={title ?? label} aria-label={label} aria-pressed={pressed} aria-busy={busy || undefined} data-main={variant === "filled" || undefined} disabled={disabled || busy} data-testid={testId} {...rest}>
      {busy || turning ? <Spinner size="sm" /> : <Icon name={icon} size={size} on={icon === "star" && pressed} />}
    </button>
  );
}
