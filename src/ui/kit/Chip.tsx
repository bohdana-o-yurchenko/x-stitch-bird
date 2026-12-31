import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import s from "./chip.module.css";

/** A round one that is pressed on or off (`pressed`), or adds one more (`add`: the only one with a line). md 30 · lg 48: a touch target. */
export function Chip({ ref, pressed, add, size = "md", icon, className, testId, type = "button", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement>; pressed?: boolean; add?: boolean; size?: "md" | "lg"; icon?: IconName; testId?: string; children?: ReactNode }) {
  const sign = icon ?? (add ? "plus" : undefined);
  return (
    <button ref={ref} type={type} className={cx(s.chip, add && s.add, size === "lg" && s.lg, className)} aria-pressed={add ? undefined : !!pressed} data-testid={testId} {...rest}>
      {sign && <Icon name={sign} size="sm" />}
      {children}
    </button>
  );
}
