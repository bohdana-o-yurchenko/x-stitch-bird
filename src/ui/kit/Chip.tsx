import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import s from "./chip.module.css";

export type TagTone = "default" | "active" | "accent" | "danger" | "success";

/** The look of a tag, for something else that must look like one (a menu's button). */
export function tagClass({ tone = "default", faded, dashed }: { tone?: TagTone; faded?: boolean; dashed?: boolean } = {}) {
  return cx(s.tag, tone !== "default" && s[tone], faded && s.faded, dashed && s.dashed);
}

/** The one tag (B64): a short word or number about a thing — a status, what's missing, what's coming. */
export function Tag({ tone, faded, dashed, children, title, className, testId, ...aria }: { tone?: TagTone; faded?: boolean; dashed?: boolean; children: ReactNode; title?: string; className?: string; testId?: string; "aria-label"?: string }) {
  return (
    <span className={cx(tagClass({ tone, faded, dashed }), className)} title={title} data-testid={testId} {...aria}>
      {children}
    </span>
  );
}

/** A chip that is pressed on or off (`pressed`), or adds one (`add`: dashed). */
export function Chip({ pressed, add, size = "md", className, testId, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean; add?: boolean; size?: "sm" | "md"; testId?: string }) {
  return <button type={type} className={cx(s.chip, pressed && s.on, add && s.add, size === "sm" && s.sm, className)} aria-pressed={add ? undefined : pressed} data-testid={testId} {...rest} />;
}
