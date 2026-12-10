"use client";

import { useId, useLayoutEffect, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { motion, usePresence } from "./motion";
import { popoverStyle, usePopover } from "./usePopover";
import s from "./popover.module.css";

/**
 * The one popover (B64): a panel by a button — the chart's groups, the shortcuts — not a dialog: the page behind stays
 * usable. Rendered into <body> by its `anchor` (below it, or above when the anchor is low), it follows it on scroll and
 * resize, and closes on Esc or a press outside both.
 */
export function Popover({ anchor, open, onClose, label, children, className, testId, data }: {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  /** Its name for screen readers. */
  label: string;
  children: ReactNode;
  className?: string;
  testId?: string;
  data?: Record<`data-${string}`, string | boolean | undefined>;
}) {
  const id = useId();
  // a menu opened from inside it is rendered into <body>, and a press there isn't a press outside
  const { pos, place } = usePopover(anchor, { open, onClose, inside: `[data-popover="${id}"], [role=menu]` });
  useLayoutEffect(() => {
    if (open) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const { shown, leaving } = usePresence(open);
  if (!shown || !pos || typeof document === "undefined") return null;
  return createPortal(
    <div className={cx(s.popover, leaving ? motion.popOut : motion.popIn, className)} style={popoverStyle(pos)} role="dialog" aria-label={label} data-popover={id} data-testid={leaving ? undefined : testId} inert={leaving || undefined} aria-hidden={leaving || undefined} {...(leaving ? {} : data)}>
      {children}
    </div>,
    document.body,
  );
}
