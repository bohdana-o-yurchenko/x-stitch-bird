import type { ReactNode } from "react";
import { Button } from "./Button";
import { cx } from "./cx";
import { motion } from "./motion";
import s from "./toast.module.css";

/** Where the toasts sit: at the bottom, in the middle; `bottom` lifts them over a status bar. */
export function ToastStack({ children, bottom, className }: { children: ReactNode; bottom?: number; className?: string }) {
  return (
    <div className={cx(s.stack, className)} style={bottom !== undefined ? ({ "--toast-bottom": `${bottom}px` } as React.CSSProperties) : undefined} aria-live="polite">
      {children}
    </div>
  );
}

/** The one toast (B64): the words, an optional action (Undo), an optional ✕. */
export function Toast({ children, action, onClose, closeLabel = "✕", leaving, testId }: { children: ReactNode; action?: { label: string; onClick: () => void }; onClose?: () => void; closeLabel?: string; /** Going: its exit plays. */ leaving?: boolean; testId?: string }) {
  return (
    <div className={cx(s.toast, leaving ? motion.riseOut : motion.riseIn)} role="status" data-testid={leaving ? undefined : testId} aria-hidden={leaving || undefined}>
      <span>{children}</span>
      {action && <Button size="sm" className={s.action} onClick={action.onClick}>{action.label}</Button>}
      {onClose && <button type="button" className={s.close} onClick={onClose} aria-label={closeLabel}>✕</button>}
    </div>
  );
}
