"use client";

import { useId, useMemo, type CSSProperties, type ReactNode } from "react";
import { FieldContext, type FieldIds } from "./control";
import { cx } from "./cx";
import s from "./field.module.css";

/**
 * A label over its control, a hint or an error under it: the error stands where the hint was, so nothing moves. The kit's
 * control inside (one) takes its name and message from here by itself. `required` is starred, `optional` said.
 */
export function Field({ label, hint, error, required, optional, group, className, style, children, testId }: {
  /** None where a card's title over it says it already (a group whose controls have names of their own). */
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  /** "optional", said at the label's end. */
  optional?: string;
  /** Not one control but several (a choice, width × height): the label names the group, each has its own name. */
  group?: boolean;
  /** Layout only. */
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  testId?: string;
}) {
  const id = useId();
  const msg = `${id}-msg`;
  const describedBy = error || hint ? msg : undefined;
  const named = label !== undefined;
  const ids = useMemo<FieldIds>(() => (group ? { labelId: named ? `${id}-label` : undefined } : { id, describedBy, invalid: !!error || undefined, required: required || undefined }), [group, named, id, describedBy, error, required]);
  const name = named && (
    <span id={`${id}-label`} className={s.label}>
      {label}
      {required && <i aria-hidden="true">*</i>}
      {optional && <span>{optional}</span>}
    </span>
  );
  return (
    <div className={cx(s.field, className)} style={style} data-testid={testId} role={group ? "group" : undefined} aria-labelledby={group && name ? `${id}-label` : undefined} aria-describedby={group ? describedBy : undefined}>
      <FieldContext value={ids}>
        {group ? <>{name}{children}</> : <label className={s.field} htmlFor={id}>{name}{children}</label>}
      </FieldContext>
      {error ? <p id={msg} className={s.error} role="alert">{error}</p> : hint ? <p id={msg} className={s.hint}>{hint}</p> : null}
    </div>
  );
}
