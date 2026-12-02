"use client";

import type { ReactNode } from "react";
import { cx } from "../common/widgets";
import s from "./projects.module.css";

/**
 * The one container of the Projects pages (like the print dialog's chart rows): a head — its name in small capitals,
 * a short summary, actions on the right — then its body; `flush` for a table edge to edge.
 */
export function Card({ title, meta, actions, children, flush, testId, className }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode; children?: ReactNode; flush?: boolean; testId?: string; className?: string }) {
  return (
    <section className={cx(s.card, className)} data-testid={testId}>
      <header className={s.cardHead}>
        <h3>{title}</h3>
        {meta ? <span className={s.cardMeta}>{meta}</span> : null}
        {actions ? <span className={s.cardActions}>{actions}</span> : null}
      </header>
      {children !== undefined && children !== null && children !== false && <div className={cx(s.cardBody, flush && s.cardFlush)}>{children}</div>}
    </section>
  );
}
