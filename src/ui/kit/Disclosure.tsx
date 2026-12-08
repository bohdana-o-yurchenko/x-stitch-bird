import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./disclosure.module.css";

/**
 * The one fold (B64): a summary line that opens what's under it. section: the side panel's sections (a header band) ·
 * inline: "▸ More" inside a form or a panel. Uncontrolled with `defaultOpen`, or controlled with `open` + `onToggle`.
 */
export function Disclosure({ summary, children, look = "inline", open, defaultOpen, onToggle, className, testId, data }: {
  summary: ReactNode;
  children: ReactNode;
  look?: "section" | "inline";
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  className?: string;
  testId?: string;
  data?: Record<`data-${string}`, string | undefined>;
}) {
  return (
    <details className={cx(s[look], className)} open={open ?? defaultOpen} data-testid={testId} onToggle={onToggle && ((e) => onToggle(e.currentTarget.open))} {...data}>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
