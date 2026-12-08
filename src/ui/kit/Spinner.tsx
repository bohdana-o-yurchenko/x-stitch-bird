import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import s from "./spinner.module.css";

/** A turning ring. xs: inside a button · sm: inline · md: on its own (waiting for something big). */
export function Spinner({ size = "sm", label, className }: { size?: "xs" | "sm" | "md"; /** Said by screen readers; none: hidden from them. */ label?: string; className?: string }) {
  return <span className={cx(s.spinner, s[size], className)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** "Loading…" in a line: the spinner and the words. */
export function Loading({ children, className, testId }: { children: ReactNode; className?: string; testId?: string }) {
  return (
    <p className={cx(s.loading, className)} role="status" data-testid={testId}>
      <Spinner size="xs" />
      {children}
    </p>
  );
}

/** A grey place for what is still coming: a box, a line of text or a circle (an avatar). */
export function Skeleton({ shape = "box", width, height, radius, className, style }: { shape?: "box" | "line" | "circle"; width?: number | string; height?: number | string; radius?: number | string; className?: string; style?: CSSProperties }) {
  return <span className={cx(s.skeleton, shape !== "box" && s[shape], className)} style={{ width, height, borderRadius: radius, ...style }} aria-hidden="true" />;
}
