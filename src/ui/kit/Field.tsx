"use client";

import { useId, type ReactNode } from "react";
import { cx } from "./cx";
import s from "./field.module.css";

/**
 * A label over a control, a hint and an error under it (B64). The control gets the ids (`children(ids)`) so the label
 * and the messages belong to it. sm: a dense column · md: a form's field — `required` starred, `optional` said.
 */
export function Field({ label, hint, error, required, optional, size = "sm", group, className, children, testId }: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  /** "optional", said at the label's end. */
  optional?: string;
  size?: "sm" | "md";
  /** Not one control but a group of them (a ButtonGroup): the label names the group. */
  group?: boolean;
  className?: string;
  children: (ids: { id: string; describedBy?: string; invalid?: boolean; required?: boolean }) => ReactNode;
  testId?: string;
}) {
  const id = useId();
  const msg = `${id}-msg`;
  const describedBy = error || hint ? msg : undefined;
  return (
    <div className={cx(s.field, size === "md" && s.fieldMd, className)} data-testid={testId} role={group ? "group" : undefined} aria-labelledby={group ? `${id}-label` : undefined}>
      <label id={`${id}-label`} htmlFor={group ? undefined : id}>
        {label}
        {required && <i aria-hidden="true">*</i>}
        {optional && <span>{optional}</span>}
      </label>
      {children({ id, describedBy, invalid: !!error || undefined, required: required || undefined })}
      {error ? <p id={msg} className={s.error} role="alert">{error}</p> : hint ? <p id={msg} className={s.hint}>{hint}</p> : null}
    </div>
  );
}

/** A label with a control inside (any control): the old `.field` — for a quick column of labelled inputs. */
export function FieldLabel({ label, children, className, testId }: { label: ReactNode; children: ReactNode; className?: string; testId?: string }) {
  return (
    <label className={cx(s.field, className)} data-testid={testId}>
      {label}
      {children}
    </label>
  );
}
