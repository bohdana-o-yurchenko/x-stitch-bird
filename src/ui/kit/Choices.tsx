import type { ReactNode } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";
import s from "./choices.module.css";

export interface Choice {
  key: string;
  title: ReactNode;
  /** What it means, under the title (or why it can't be chosen). */
  hint?: ReactNode;
  /** A small drawing before the title. */
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** It runs (a file being read): a spinner in place of the arrow, every choice waits. */
  busy?: boolean;
  testId?: string;
}

/**
 * One of a few ways on (B64): rows in one frame — an icon, a title and what it means, an arrow; a press goes on at
 * once (a dialog's first step: how to make a new project).
 */
export function Choices({ items, label, className, testId }: { items: Choice[]; /** The group's name for screen readers. */ label?: string; className?: string; testId?: string }) {
  const waiting = items.some((c) => c.busy);
  return (
    <div className={cx(s.choices, className)} role="group" aria-label={label} aria-busy={waiting || undefined} data-testid={testId}>
      {items.map((c) => (
        <button key={c.key} type="button" className={s.choice} onClick={c.onClick} disabled={c.disabled || waiting} aria-busy={c.busy || undefined} data-testid={c.testId}>
          {c.icon && <span className={s.icon} aria-hidden>{c.icon}</span>}
          <span className={s.text}>
            <span className={s.title}>{c.title}</span>
            {c.hint && <span className={s.hint}>{c.hint}</span>}
          </span>
          <span className={s.end} aria-hidden>
            {c.busy ? <Spinner size="sm" /> : (
              <svg width="16" height="16" viewBox="0 0 24 24" className={s.arrow}>
                <path d="M9 5.5l6.5 6.5L9 18.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
