import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./card.module.css";

export type CardProps = {
  /** The head: its name in small capitals. None: a plain card (padded body, no head band). */
  title?: ReactNode;
  /** A short summary beside the name. */
  meta?: ReactNode;
  /** Buttons at the head's right end. */
  actions?: ReactNode;
  children?: ReactNode;
  /** The body edge to edge (a table). */
  flush?: boolean;
  tone?: "default" | "danger";
  testId?: string;
  className?: string;
  id?: string;
};

/** The one card (B64): a framed box — a head (name, summary, actions), then its body. */
export function Card({ title, meta, actions, children, flush, tone, testId, className, id }: CardProps) {
  const body = children !== undefined && children !== null && children !== false;
  if (title === undefined)
    return (
      <section id={id} className={cx(s.card, s.plain, tone === "danger" && s.danger, className)} data-card="" data-testid={testId}>
        {children}
      </section>
    );
  return (
    <section id={id} className={cx(s.card, tone === "danger" && s.danger, className)} data-card="" data-testid={testId}>
      <header className={s.head}>
        <h3>{title}</h3>
        {meta ? <span className={s.meta}>{meta}</span> : null}
        {actions ? <span className={s.actions}>{actions}</span> : null}
      </header>
      {body && <div className={cx(s.body, flush && s.flush)} data-card-flush={flush ? "" : undefined}>{children}</div>}
    </section>
  );
}

/**
 * A card that folds to its head by a click on its name. `folded` / `onFold` hold the state (kept elsewhere, e.g. in
 * this browser); `foldLabel(folded)` names the button.
 */
export function FoldCard({ title, folded, onFold, foldLabel, foldTestId, children, ...card }: Omit<CardProps, "title"> & { title: string; folded: boolean; onFold: (folded: boolean) => void; foldLabel: (folded: boolean) => string; foldTestId?: string }) {
  return (
    <Card
      {...card}
      className={cx(card.className, folded && s.folded)}
      title={
        <button type="button" className={s.foldButton} aria-expanded={!folded} title={foldLabel(folded)} onClick={() => onFold(!folded)} data-testid={foldTestId}>
          <span className={s.foldMark} aria-hidden>▾</span>
          {title}
        </button>
      }
    >
      {folded ? null : children}
    </Card>
  );
}
