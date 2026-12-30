import type { ReactNode } from "react";
import { Button } from "./Button";
import { cx } from "./cx";
import { motion } from "./motion";
import { Placeholder } from "./Placeholder";
import { Waiting } from "./Spinner";
import s from "./async.module.css";

/**
 * The one way to show something loaded (B65): while it comes, its kept place (`waiting`, as high as it will be —
 * nothing moves when it arrives; none: a list's); if it can't come, an error with Try again (`offline`: it can't be reached); if there's nothing, the empty placeholder; then the content,
 * fading in. `data`: undefined / null while loading.
 */
export function AsyncView<T>({ data, failed, offline, fallback, onRetry, waiting = <Waiting />, errorLine, errorTitle, errorHint, retryLabel, errorTestId, isEmpty, empty, size = "sm", className, children }: {
  data: T | null | undefined;
  failed?: boolean;
  /** What failed is out of reach (the account's: projects, the stash), not broken: the error has the candle. */
  offline?: boolean;
  /**
   * What still shows when it couldn't come (the catalogue without one's own colours, this browser's checks without the
   * account's): the error with Try again above, then the content of this.
   */
  fallback?: T;
  onRetry?: () => void;
  waiting?: ReactNode;
  /** What couldn't be read (needed where it can fail). */
  errorTitle?: string;
  errorHint?: string;
  /** The error as a line and Try again, without a stork: in a card full of pictures already. */
  errorLine?: boolean;
  retryLabel?: string;
  errorTestId?: string;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  size?: "sm" | "md";
  /** The content's box (it takes the place that was kept): its layout class. */
  className?: string;
  children: (data: T) => ReactNode;
}) {
  if (data === null || data === undefined) {
    if (!failed) return <div className={className} aria-busy="true">{waiting}</div>;
    const again = onRetry && <Button size={errorLine ? "sm" : size} icon="retry" onClick={onRetry} testId="retry">{retryLabel}</Button>;
    const error = errorLine ? (
      <div role="alert" className={cx(s.line, motion.fadeIn)} data-testid={errorTestId}><p>{errorTitle}</p>{again}</div>
    ) : (
      <Placeholder kind="error" size={size} art={offline ? "offline" : "failed"} title={errorTitle ?? ""} hint={errorHint} className={cx(fallback !== undefined && s.above, motion.fadeIn)} testId={errorTestId}>
        {again}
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
