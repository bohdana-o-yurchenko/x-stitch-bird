"use client";

import { NAME } from "@/core/text/limits";
import { controlClass } from "../kit";
import { cx } from "./widgets";

/** A field that appears where a new name is typed (a brand): Enter or leaving it with text keeps the name, Escape (not
 * passed on) or nothing typed gives it up. */
export function InlineName({ label, onDone, onCancel, className }: { label: string; onDone: (name: string) => void; onCancel: () => void; className?: string }) {
  const finish = (name: string) => (name.trim() ? onDone(name) : onCancel());
  return (
    <input className={cx(controlClass(), className)} maxLength={NAME} autoFocus placeholder={label} aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          finish(e.currentTarget.value);
        } else if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      onBlur={(e) => finish(e.currentTarget.value)} />
  );
}
