import { cx } from "./cx";
import { motion } from "./motion";
import s from "./spinner.module.css";

/** A turning ring. sm 18: in a control or a line, in its colour · lg 32: a place that waits longer than a second (a page, a list, a picture). */
export function Spinner({ size = "lg", label, className }: { size?: "sm" | "lg"; /** Said by screen readers; none: hidden from them. */ label?: string; className?: string }) {
  return <span className={cx(s.spinner, size === "lg" && s.lg, className)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/**
 * The place of what is still coming: as high as that will be (`height`; none: a list's), so nothing moves when it is there. It
 * is empty for a second, then the spinner turns in it. `size` sm: a small place, a picture in a row.
 */
export function Waiting({ height, size, label, className, testId }: { height?: number | string; size?: "sm" | "lg"; label?: string; className?: string; testId?: string }) {
  return (
    <div className={cx(s.waiting, className)} style={{ height }} data-testid={testId}>
      <span className={cx(motion.fadeIn, motion.late)}><Spinner size={size} label={label} /></span>
    </div>
  );
}
