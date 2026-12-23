"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useCopyCode } from "./useCopyCode";
import { cx } from "./widgets";
import { useChoice } from "../hooks/useChoice";
import s from "./materialPanel.module.css";
import { IconButton, motion } from "../kit";
import { panelStyles } from "./materialsStyles";

// for the fabric panel's view, until it has its card (task 5.3): a view may not import `UsesList` (read as a hook)
export { UsesRow } from "./UsesList";

/**
 * What's good to know but not the main thing (SPEC §15.79): a colour's equivalents, shades and similar ones (a fabric's
 * look and other colours) — folded under one line, closed at first; open or closed is kept in this browser. Opening
 * and closing slide, as the series under a brand do.
 */
export function MoreFold({ title, testId, children }: { title: string; testId?: string; children: React.ReactNode }) {
  const [open, setOpen] = useChoice("colourMore", ["closed", "open"] as const, "closed");
  const on = open === "open";
  return (
    <section className={cx(panelStyles.section, s.more)} data-testid={testId}>
      <button type="button" className={s.moreHead} aria-expanded={on} onClick={() => setOpen(on ? "closed" : "open")} data-testid={testId ? `${testId}-toggle` : undefined}>
        <span className={cx(s.moreArrow, on && s.moreArrowOn)} aria-hidden>▸</span>
        {title}
      </button>
      <div className={cx(s.moreFold, on && s.moreFoldOpen)} inert={!on}>
        <div className={panelStyles.moreBody}>{children}</div>
      </div>
    </section>
  );
}

/** A code that copies itself when clicked (as the precise colour does): says so for a moment. */
export function CopyCode({ text, show = text }: { text: string; show?: string }) {
  const t = useTranslations("projectsPage");
  const copy = useCopyCode();
  return <button type="button" className={s.copyCode} title={t("copyCode", { code: text })} onClick={() => copy(text)} data-testid="copy-code">{show}</button>;
}

/**
 * The frame of a colour's (or fabric's, or stitch's) panel (SPEC §15.57): on a wide screen a column beside the list;
 * narrower (`sheet`), a sheet from the bottom that slides away on ✕ or Escape. Another item fades its content in.
 */
export function PanelShell({ sheet, label, bodyKey, onClose, testId, children }: { sheet: boolean; label: string; bodyKey: string; onClose: () => void; testId: string; children: ReactNode }) {
  const t = useTranslations("threadsPage");
  // closing the sheet slides it away first
  const [closing, setClosing] = useState(false);
  const close = () => {
    setClosing(true);
    setTimeout(onClose, 150);
  };
  useEffect(() => {
    if (!sheet) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || document.querySelector("[role=dialog]")) return;
      setClosing(true);
      setTimeout(onClose, 150);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet, onClose]);
  return (
    <aside className={cx(panelStyles.panel, sheet ? panelStyles.sheet : panelStyles.column, closing && motion.riseOut)} aria-label={label} data-testid={testId}>
      {sheet && <IconButton label={t("close")} className={panelStyles.close} onClick={close}>✕</IconButton>}
      <div key={bodyKey} className={panelStyles.body}>{children}</div>
    </aside>
  );
}

/** `PanelShell` with the places a card fills, from the top: the swatch, the title and what's said under it, the actions, the stash, what's folded away, the designs or projects it's in. */
export function MaterialPanel({ swatch, title, facts, actions, stash, more, uses, ...shell }: Omit<Parameters<typeof PanelShell>[0], "children"> & {
  swatch: ReactNode;
  title: ReactNode;
  facts: ReactNode;
  actions: ReactNode;
  stash?: ReactNode;
  more?: ReactNode;
  uses?: ReactNode;
}) {
  return (
    <PanelShell {...shell}>
      {swatch}
      <div className={panelStyles.head}>
        <h2>{title}</h2>
        {facts}
      </div>
      <div className={panelStyles.actions}>{actions}</div>
      {stash}
      {more}
      {uses}
    </PanelShell>
  );
}
