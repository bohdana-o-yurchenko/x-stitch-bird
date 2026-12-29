"use client";

import { Children, isValidElement, useId, type ReactNode } from "react";
import { cx } from "./cx";
import { useGround } from "./ground";
import { Icon } from "./Icon";
import { Moving } from "./Moving";
import { useKitTexts } from "./texts";
import s from "./toast.module.css";

/** How long a toast that went well stays, ms. A failure stays until it is closed. */
export const TOAST_MS = 6000;

/** Where the toasts sit: at the bottom, in the middle; `bottom` lifts them over a status bar. One gone, the others close up. */
export function ToastStack({ children, bottom, className }: { children: ReactNode; bottom?: number; className?: string }) {
  return (
    <div className={cx(s.stack, className)} style={bottom !== undefined ? ({ "--toast-bottom": `${bottom}px` } as React.CSSProperties) : undefined} aria-live="polite">
      <Moving by={Children.toArray(children).map((c) => (isValidElement(c) ? c.key : "")).join()} only="stay">{children}</Moving>
    </div>
  );
}

/** The one word after an action: what was done, a way back (Undo) or on, and ✕, always. `bad`: it failed — red, said at once. */
export function Toast({ children, action, bad, onClose, testId }: { children: ReactNode; action?: { label: string; onClick: () => void }; bad?: boolean; onClose: () => void; testId?: string }) {
  const { close } = useKitTexts();
  const [ground] = useGround("rise", { flow: true }), id = useId();
  return (
    <div ref={ground} data-move={id} className={cx(s.toast, bad && s.bad)} role={bad ? "alert" : "status"} data-testid={testId}>
      <span className={s.words}>{children}</span>
      {action && <button type="button" className={s.action} onClick={action.onClick}>{action.label}</button>}
      <button type="button" className={s.close} onClick={onClose} aria-label={close}><Icon name="x" /></button>
    </div>
  );
}
