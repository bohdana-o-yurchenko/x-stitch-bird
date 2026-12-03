"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { remembered } from "../threads/useChoice";
import { cx } from "../common/widgets";
import s from "./projects.module.css";

type CardProps = { title: ReactNode; meta?: ReactNode; actions?: ReactNode; children?: ReactNode; flush?: boolean; testId?: string; className?: string };

/**
 * The one container of the Projects pages (like the print dialog's chart rows): a head — its name in small capitals,
 * a short summary, actions on the right — then its body; `flush` for a table edge to edge.
 */
export function Card({ title, meta, actions, children, flush, testId, className }: CardProps) {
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

/** A card that folds to its head by a click on its name; folded or not is kept in this browser (`fold`). */
export function FoldCard({ fold, title, children, ...card }: Omit<CardProps, "title"> & { title: string; fold: string }) {
  const t = useTranslations("projectsPage");
  const key = `stitchwork.fold.${fold}`;
  const [folded, setFolded] = useState(() => remembered(key) === "1");
  const toggle = () => {
    setFolded(!folded);
    try {
      if (folded) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
    } catch {}
  };
  return (
    <Card {...card} className={cx(card.className, folded && s.cardFolded)}
      title={<button type="button" className={s.foldButton} aria-expanded={!folded} title={t(folded ? "unfoldGroup" : "foldGroup", { name: title })} onClick={toggle} data-testid={`fold-${fold}`}><span className={s.foldMark} aria-hidden>▾</span>{title}</button>}>
      {folded ? null : children}
    </Card>
  );
}
