"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, usePresence } from "./motion";
import { useBackClose } from "./overlays";
import { cx } from "./cx";
import s from "./drawer.module.css";

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * The burger menu's panel (mobile plan 2.4): from the left edge over the page, the page dimmed behind it. A press on
 * the dimmed part, Esc and Android back close it; Tab stays inside; the focus goes back to the button that opened it.
 */
export function Drawer({ open, onClose, label, children, testId }: { open: boolean; onClose: () => void; /** Its name for screen readers. */ label: string; children: ReactNode; testId?: string }) {
  const { shown, leaving } = usePresence(open, "base");
  const panel = useRef<HTMLElement>(null);
  useBackClose(open, onClose);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [open, onClose]);
  if (!shown || typeof document === "undefined") return null;
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panel.current) return;
    const all = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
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
  return createPortal(
    <div className={cx(s.backdrop, leaving ? motion.fadeOut : motion.fadeIn)} onPointerDown={(e) => e.target === e.currentTarget && onClose()} inert={leaving || undefined}>
      <aside ref={panel} className={cx(s.panel, motion.fromLeft, leaving ? motion.sideOut : motion.sideIn)} role="dialog" aria-modal="true" aria-label={label} data-testid={testId} onKeyDown={trap}>
        {children}
      </aside>
    </div>,
    document.body,
  );
}
