import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import s from "./spinner.module.css";

/** A turning ring. sm 18: in a control or a line, in its colour · lg 32: a place that waits longer than a second (a page, a list, a picture). */
export function Spinner({ size = "lg", label, className }: { size?: "sm" | "lg"; /** Said by screen readers; none: hidden from them. */ label?: string; className?: string }) {
  return <span className={cx(s.spinner, size === "lg" && s.lg, className)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** "Loading…" in a line: the spinner and the words. */
export function Loading({ children, className, testId }: { children: ReactNode; className?: string; testId?: string }) {
  return (
    <p className={cx(s.loading, className)} role="status" data-testid={testId}>
      <Spinner size="sm" />
      {children}
    </p>
  );
}

/** A grey place for what is still coming: a box, a line of text or a circle (an avatar). */
export function Skeleton({ shape = "box", width, height, radius, className, style }: { shape?: "box" | "line" | "circle"; width?: number | string; height?: number | string; radius?: number | string; className?: string; style?: CSSProperties }) {
  return <span className={cx(s.skeleton, shape !== "box" && s[shape], className)} style={{ width, height, borderRadius: radius, ...style }} aria-hidden="true" />;
}
