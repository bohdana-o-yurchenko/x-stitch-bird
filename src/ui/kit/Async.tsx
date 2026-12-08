import type { ReactNode } from "react";
import { Button } from "./Button";
import { cx } from "./cx";
import { motion } from "./motion";
import { Placeholder } from "./Placeholder";

/**
 * The one way to show something loaded (B65): while it comes, its skeleton (the same shape — nothing moves when it
 * arrives); if it can't come, an error with Try again; if there's nothing, the empty placeholder; then the content,
 * fading in. `data`: undefined / null while loading.
 */
export function AsyncView<T>({ data, failed, fallback, onRetry, skeleton, errorTitle, errorHint, retryLabel, errorTestId, isEmpty, empty, size = "sm", className, children }: {
  data: T | null | undefined;
  failed?: boolean;
  /**
   * What still shows when it couldn't come (the catalogue without one's own colours, this browser's checks without the
   * account's): the error with Try again above, then the content of this.
   */
  fallback?: T;
  onRetry?: () => void;
  skeleton: ReactNode;
  /** What couldn't be read (needed where it can fail). */
  errorTitle?: string;
  errorHint?: string;
  retryLabel?: string;
  errorTestId?: string;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  size?: "sm" | "md";
  /** The content's box (it takes the place the skeleton had): its layout class. */
  className?: string;
  children: (data: T) => ReactNode;
}) {
  if (data === null || data === undefined) {
    if (!failed) return <div className={className} aria-busy="true">{skeleton}</div>;
    const error = (
      <Placeholder kind="error" size={size} title={errorTitle ?? ""} hint={errorHint} className={motion.fadeIn} testId={errorTestId}>
        {onRetry && <Button size={size} onClick={onRetry} testId="retry">{retryLabel}</Button>}
      </Placeholder>
    );
    if (fallback === undefined) return error;
    return (
      <>
        {error}
        <div className={cx(className, motion.fadeIn)}>{children(fallback)}</div>
      </>
    );
  }
  if (isEmpty?.(data) && empty) return <div className={cx(className, motion.fadeIn)}>{empty}</div>;
  return <div className={cx(className, motion.fadeIn)}>{children(data)}</div>;
}
