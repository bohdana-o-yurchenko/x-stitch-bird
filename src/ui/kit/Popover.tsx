"use client";

import { useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { useDevice } from "./device";
import { focusables } from "./focusables";
import { useFloatHost } from "./host";
import { Modal } from "./Modal";
import { motion, usePresence } from "./motion";
import { popoverStyle, usePopover } from "./usePopover";
import s from "./popover.module.css";

export interface PopoverProps {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  /** Its name for screen readers; on a phone, the sheet's title. */
  label: string;
  /** The same name shown over its content. */
  titled?: boolean;
  children: ReactNode;
  className?: string;
  testId?: string;
  data?: Record<`data-${string}`, string | boolean | undefined>;
}

/**
 * The one pop-up: a panel by a button — the chart's groups, the shortcuts — not a dialog: the page behind stays usable.
 * Below its `anchor`, or above when that is low; it follows it on scroll and resize. The focus goes in, and back to the
 * button; Esc or a press outside both closes it. On a phone it is a sheet.
 */
export function Popover(props: PopoverProps) {
  const phone = useDevice() === "phone";
  const { open, onClose, label, children, testId, data } = props;
  if (!phone) return <Floating {...props} />;
  return open ? <Modal sheet title={label} onClose={onClose} testId={testId} dialogProps={data}>{children}</Modal> : null;
}

function Floating({ anchor, open, onClose, label, titled, children, className, testId, data }: PopoverProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const host = useFloatHost();
  // a menu opened from inside it is rendered into <body>, and a press there isn't a press outside
  const { pos, place, pressedOut } = usePopover(anchor, { open, onClose, inside: `[data-popover="${id}"], [role=menu], [role=listbox]` });
  useLayoutEffect(() => {
    if (open) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const { shown, leaving } = usePresence(open);
  const there = open && !!pos;
  useLayoutEffect(() => {
    if (!there) return;
    const el = box.current, button = anchor.current, out = pressedOut;
    if (!el?.contains(document.activeElement)) el?.focus({ preventScroll: true });
    return () => {
      // only when the focus would be lost with it: a press outside has put it where that press was
      if (out.current || !(el?.contains(document.activeElement) || document.activeElement === document.body)) return;
      const to = button?.matches("button, a[href]") ? button : button ? focusables(button)[0] : null;
      to?.focus({ preventScroll: true });
    };
  }, [there, anchor, pressedOut]);
  if (!shown || !pos || typeof document === "undefined") return null;
  return createPortal(
    <div ref={box} tabIndex={-1} className={cx(s.popover, leaving ? motion.popOut : motion.popIn, className)} style={popoverStyle(pos)} role="dialog" aria-label={label} data-popover={id} data-testid={leaving ? undefined : testId} inert={leaving || undefined} aria-hidden={leaving || undefined} {...(leaving ? {} : data)}>
      {titled && <p className={s.title}>{label}</p>}
      {children}
    </div>,
    host ?? document.body,
  );
}
