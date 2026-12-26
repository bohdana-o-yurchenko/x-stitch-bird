"use client";

import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { motion } from "./motion";
import { useKitTexts } from "./texts";
import s from "./toast.module.css";

/** How long a toast that went well stays, ms. A failure stays until it is closed. */
export const TOAST_MS = 6000;

/** Where the toasts sit: at the bottom, in the middle; `bottom` lifts them over a status bar. */
export function ToastStack({ children, bottom, className }: { children: ReactNode; bottom?: number; className?: string }) {
  return (
    <div className={cx(s.stack, className)} style={bottom !== undefined ? ({ "--toast-bottom": `${bottom}px` } as React.CSSProperties) : undefined} aria-live="polite">
      {children}
    </div>
  );
}

/** The one word after an action: what was done, a way back (Undo) or on, and ✕, always. `bad`: it failed — red, said at once. */
export function Toast({ children, action, bad, onClose, leaving, testId }: { children: ReactNode; action?: { label: string; onClick: () => void }; bad?: boolean; onClose: () => void; /** Going: its exit plays. */ leaving?: boolean; testId?: string }) {
  const { close } = useKitTexts();
  return (
    <div className={cx(s.toast, bad && s.bad, leaving ? motion.riseOut : motion.riseIn)} role={bad ? "alert" : "status"} data-testid={leaving ? undefined : testId} aria-hidden={leaving || undefined} inert={leaving || undefined}>
      <span className={s.words}>{children}</span>
      {action && <button type="button" className={s.action} onClick={action.onClick}>{action.label}</button>}
      <button type="button" className={s.close} onClick={onClose} aria-label={close}><Icon name="x" /></button>
    </div>
  );
}
