"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { openPopovers } from "./usePopover";
import { cx } from "./cx";
import s from "./modal.module.css";

export interface ModalButton {
  label: string;
  primary?: boolean;
  /** The confirming button of a delete. */
  danger?: boolean;
  disabled?: boolean;
  /** Return false to keep the dialog open. */
  onClick?: () => unknown;
  testId?: string;
}

/** Open dialogs, the last on top: Esc closes only the top one (a drawer opened from a dialog). */
const open: object[] = [];

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * The one dialog (B64). Into <body>: opened from inside a card or a list row, it would be in their stacking context —
 * the cards after it and sticky bars drawn over it. What happens in it stays in it (React passes events up through a
 * portal: a click must not reach the row it was opened from, nor a press start dragging that row). Esc and a press on
 * the backdrop close it; Tab stays inside; the focus goes back where it was when it closes.
 *
 * The foot: `buttons` (a slow one — a Promise — spins and every button waits), or a foot of its own (`foot`).
 * `titleExtra`: beside the title (the "?" to the help).
 */
export function Modal({ title, narrow, wide, full, children, buttons, foot, onClose, titleExtra, closeLabel, hideTitle, onSubmit, locked, className, testId, dialogProps }: {
  title: string;
  /** A short form (add a thread). */
  narrow?: boolean;
  wide?: boolean;
  full?: boolean;
  /** A ✕ in the head that closes it (its name). */
  closeLabel?: string;
  /** The title only for screen readers: the body has a head of its own (sign in). */
  hideTitle?: boolean;
  /** A form: Enter submits it. */
  onSubmit?: () => void;
  /** While something runs: Esc, the backdrop and ✕ don't close it. */
  locked?: boolean;
  children: ReactNode;
  buttons?: ModalButton[];
  foot?: ReactNode;
  onClose: () => void;
  titleExtra?: ReactNode;
  className?: string;
  testId?: string;
  /** More attributes on the dialog element (`data-no-shortcuts`…). */
  dialogProps?: Record<`data-${string}`, string | boolean | undefined>;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const alive = useRef(true);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alive.current = true;
    const before = document.activeElement as HTMLElement | null;
    return () => {
      alive.current = false;
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  const [me] = useState(() => ({}));
  useEffect(() => {
    open.push(me);
    return () => {
      open.splice(open.indexOf(me), 1);
    };
  }, [me]);
  useEffect(() => {
    // a menu or a popover open over it takes Esc first
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && open[open.length - 1] === me && !locked && !openPopovers.count && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, me, locked]);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const all = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!all.length) return;
    const first = all[0]!, last = all[all.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const head = hideTitle ? null : closeLabel ? (
    <header className={s.head}>
      <h2>{title}{titleExtra}</h2>
      <button type="button" className={s.close} onClick={onClose} aria-label={closeLabel} title={closeLabel} disabled={locked}>✕</button>
    </header>
  ) : (
    <h2>{title}{titleExtra}</h2>
  );
  const Box = onSubmit ? "form" : "div";
  const dialog = (
    <div className={s.backdrop} onPointerDown={(e) => e.target === e.currentTarget && !locked && onClose()} onClick={stop} onDoubleClick={stop} onDragStart={stop}>
      <Box
        ref={box as React.RefObject<never>}
        className={cx(s.modal, narrow && s.narrow, wide && s.wide, full && s.full, className)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        onKeyDown={trapTab}
        noValidate={onSubmit ? true : undefined}
        onSubmit={onSubmit && ((e: React.FormEvent) => {
          e.preventDefault();
          onSubmit();
        })}
        {...dialogProps}
      >
        {head}
        {hideTitle && closeLabel && <button type="button" className={cx(s.close, s.closeCorner)} onClick={onClose} aria-label={closeLabel} title={closeLabel} disabled={locked}>✕</button>}
        <div className={s.body}>{children}</div>
        {foot ?? (
          <div className={s.foot}>
            {(buttons ?? []).map((b) => (
              <Button
                key={b.label}
                variant={b.danger ? "danger" : b.primary ? "primary" : "default"}
                autoFocus={b.danger}
                disabled={b.disabled || (pending !== null && pending !== b.label)}
                busy={pending === b.label}
                testId={b.testId}
                onClick={async () => {
                  // a slow action (saving, uploading): every button waits, the pressed one spins
                  const r = b.onClick?.();
                  if (r instanceof Promise) {
                    setPending(b.label);
                    let ok: unknown;
                    try {
                      ok = await r;
                    } finally {
                      if (alive.current) setPending(null);
                    }
                    if (ok !== false) onClose();
                  } else if (r !== false) onClose();
                }}
              >
                {b.label}
              </Button>
            ))}
          </div>
        )}
      </Box>
    </div>
  );
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}

/** A dialog's foot of its own (`Modal foot={…}`): buttons to the right, as the usual foot. */
export function ModalFoot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(s.foot, className)}>{children}</div>;
}
