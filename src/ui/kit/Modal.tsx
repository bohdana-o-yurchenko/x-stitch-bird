"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { exitMs, motion } from "./motion";
import { openPopovers } from "./usePopover";
import { useBackClose } from "./overlays";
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

/** The open dialog's close (with its exit): for a foot of its own (`ModalClose`) and what's inside. */
const CloseContext = createContext<() => void>(() => {});
/** Closes the dialog it is in, as Esc and ✕ do (it plays the exit). */
export const useModalClose = () => useContext(CloseContext);

/** A dialog's Cancel / Close in a foot of its own: closes it as Esc does. */
export function ModalClose({ children, testId }: { children: ReactNode; testId?: string }) {
  const close = useModalClose();
  return <Button onClick={close} testId={testId}>{children}</Button>;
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
export function Modal({ title, narrow, wide, full, sheet, children, buttons, foot, onClose, titleExtra, closeLabel, hideTitle, onSubmit, locked, className, testId, dialogProps }: {
  title: string;
  /** A short form (add a thread). */
  narrow?: boolean;
  wide?: boolean;
  full?: boolean;
  /** A bottom sheet, not a box in the middle (phones and tablets): the same dialog, touch-sized; Android back closes it. */
  sheet?: boolean;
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
  /**
   * Closing tells the owner at once (the app's state moves on — a next dialog may open in its place); what's seen going
   * out is a still copy of it playing the exit, inert, gone after it.
   */
  const backdrop = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    const ms = exitMs(sheet ? "base" : "out");
    const el = backdrop.current;
    if (ms && el) {
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.inert = true;
      ghost.setAttribute("aria-hidden", "true");
      ghost.removeAttribute("data-testid");
      ghost.querySelectorAll("[data-testid], [role=dialog]").forEach((n) => {
        n.removeAttribute("data-testid");
        n.removeAttribute("role");
      });
      ghost.classList.replace(motion.fadeIn!, motion.fadeOut!);
      const box = ghost.firstElementChild as HTMLElement | null;
      box?.classList.replace(motion.riseIn!, motion.riseOut!);
      box?.classList.replace(motion.sheetIn!, motion.sheetOut!);
      document.body.appendChild(ghost);
      setTimeout(() => ghost.remove(), ms);
    }
    onClose();
  }, [onClose, sheet]);
  // Android back closes it (a sheet only: a laptop's dialog has no back)
  useBackClose(!!sheet && !locked, close);
  useEffect(() => {
    open.push(me);
    return () => {
      open.splice(open.indexOf(me), 1);
    };
  }, [me]);
  useEffect(() => {
    // a menu or a popover open over it takes Esc first
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && open[open.length - 1] === me && !locked && !openPopovers.count && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, me, locked]);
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
      <button type="button" className={s.close} onClick={close} aria-label={closeLabel} title={closeLabel} disabled={locked}>✕</button>
    </header>
  ) : (
    <h2>{title}{titleExtra}</h2>
  );
  const Box = onSubmit ? "form" : "div";
  const dialog = (
    <div ref={backdrop} className={cx(s.backdrop, sheet && s.sheetBackdrop, motion.fadeIn)} onPointerDown={(e) => e.target === e.currentTarget && !locked && close()} onClick={stop} onDoubleClick={stop} onDragStart={stop}>
      <Box
        ref={box as React.RefObject<never>}
        className={cx(s.modal, narrow && s.narrow, wide && s.wide, full && s.full, sheet && s.sheet, sheet ? motion.sheetIn : motion.riseIn, className)}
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
        {hideTitle && closeLabel && <button type="button" className={cx(s.close, s.closeCorner)} onClick={close} aria-label={closeLabel} title={closeLabel} disabled={locked}>✕</button>}
        <div className={s.body}>{children}</div>
        {foot ?? (
          <div className={s.foot}>
            {(buttons ?? []).map((b) => (
              <Button
                key={b.label}
                variant={b.danger ? "danger" : b.primary ? "primary" : undefined}
                size={sheet ? "lg" : undefined}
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
                    if (ok !== false) close();
                  } else if (r !== false) close();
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
  const wrapped = <CloseContext.Provider value={close}>{dialog}</CloseContext.Provider>;
  return typeof document === "undefined" ? wrapped : createPortal(wrapped, document.body);
}

/** A dialog's foot of its own (`Modal foot={…}`): buttons to the right, as the usual foot. */
export function ModalFoot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(s.foot, className)}>{children}</div>;
}
