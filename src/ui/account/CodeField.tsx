"use client";

import { TextField } from "../kit";
import s from "./codeField.module.css";

/**
 * The emailed code (canvas S5-signin-web-parts): one field — pasting and filling in from the mail work — drawn as a box
 * for each digit. The field lies over the boxes, unseen; a `Field` around it gives it its name and its error.
 */
export function CodeField({ length, value, onChange, ref, testId }: { length: number; value: string; onChange: (value: string) => void; ref?: React.Ref<HTMLInputElement>; testId?: string }) {
  return (
    <span className={s.code}>
      <span className={s.boxes} aria-hidden="true" data-testid={testId && `${testId}-boxes`}>
        {Array.from({ length }, (_, i) => <span key={i} className={i === value.length ? s.next : undefined}>{value[i]}</span>)}
      </span>
      <TextField ref={ref} size="lg" className={s.input} inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={length} value={value} onChange={onChange} testId={testId} />
    </span>
  );
}
