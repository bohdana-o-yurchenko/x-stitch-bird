import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import s from "./chip.module.css";

export type TagTone = "default" | "active" | "accent" | "danger" | "success";

/** The look of a tag, for something else that must look like one (a menu's button). */
export function tagClass({ tone = "default", faded, dashed, size }: { tone?: TagTone; faded?: boolean; dashed?: boolean; size?: "md" | "lg" } = {}) {
  return cx(s.tag, tone !== "default" && s[tone], faded && s.faded, dashed && s.dashed, size === "lg" && s.tagLg);
}

/** The one tag (B64): a short word or number about a thing — a status, what's missing, what's coming. */
export function Tag({ tone, faded, dashed, size, children, title, className, testId, ...aria }: { tone?: TagTone; faded?: boolean; dashed?: boolean; size?: "md" | "lg"; children: ReactNode; title?: string; className?: string; testId?: string; "aria-label"?: string }) {
  return (
    <span className={cx(tagClass({ tone, faded, dashed, size }), className)} title={title} data-testid={testId} {...aria}>
      {children}
    </span>
  );
}

/** A chip that is pressed on or off (`pressed`), or adds one (`add`: dashed). */
export function Chip({ pressed, add, size = "md", className, testId, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean; add?: boolean; size?: "sm" | "md" | "lg"; testId?: string }) {
  return <button type={type} className={cx(s.chip, pressed && s.on, add && s.add, size !== "md" && s[size], className)} aria-pressed={add ? undefined : pressed} data-testid={testId} {...rest} />;
}
