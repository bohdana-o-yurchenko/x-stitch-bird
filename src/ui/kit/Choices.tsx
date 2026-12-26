import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Spinner";
import s from "./choices.module.css";

export interface ChoiceTile {
  key: string;
  title: ReactNode;
  /** What it means, under the title (or why it can't be chosen). */
  hint?: ReactNode;
  icon?: IconName;
  onClick: () => void;
  disabled?: boolean;
  /** It runs (a file being read): a spinner in place of the arrow, every choice waits. */
  busy?: boolean;
  /** It loses something: red, the last one, after a line. */
  danger?: boolean;
  testId?: string;
}

/**
 * One of a few ways on (B64): a tile each — a sign, a title and what it means, an arrow; a press goes on at once (a
 * dialog's first step: how to make a new project).
 */
export function Choices({ items, label, className, testId }: { items: ChoiceTile[]; /** The group's name for screen readers. */ label?: string; className?: string; testId?: string }) {
  const waiting = items.some((c) => c.busy);
  return (
    <div className={cx(s.choices, className)} role="group" aria-label={label} aria-busy={waiting || undefined} data-testid={testId}>
      {items.map((c) => (
        <button key={c.key} type="button" className={cx(s.choice, c.danger && s.danger)} onClick={c.onClick} disabled={c.disabled || waiting} aria-busy={c.busy || undefined} data-testid={c.testId}>
          {c.icon && <Icon name={c.icon} size="lg" />}
          <span className={s.text}>
            <b>{c.title}</b>
            {c.hint && <small>{c.hint}</small>}
          </span>
          {c.busy ? <Spinner size="sm" /> : <Icon name="right" />}
        </button>
      ))}
    </div>
  );
}
