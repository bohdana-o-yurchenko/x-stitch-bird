import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./placeholder.module.css";

/**
 * The one placeholder (B64): nothing here yet, nothing found, something went wrong, or a page that isn't. A picture
 * (`art`: the bird today, B66's drawings later), what that means, and what can be done (`children`: buttons).
 * md: a page's main place · sm: a panel, a dialog, a list.
 */
export function Placeholder({ kind = "empty", title, hint, art, children, size = "md", heading = "h1", testId, className }: {
  kind?: "empty" | "error" | "notFound";
  title: ReactNode;
  hint?: ReactNode;
  art?: ReactNode;
  children?: ReactNode;
  size?: "sm" | "md";
  /** The title's level: h1 when it is the page's main words, h2 inside a page. */
  heading?: "h1" | "h2";
  testId?: string;
  className?: string;
}) {
  const H = heading;
  return (
    <section className={cx(s.placeholder, size === "sm" && s.sm, kind === "error" && s.error, className)} role={kind === "error" ? "alert" : undefined} data-kind={kind} data-testid={testId}>
      {size === "md" && art}
      <H>{title}</H>
      {hint && <p>{hint}</p>}
      {children && <div className={s.actions}>{children}</div>}
    </section>
  );
}
