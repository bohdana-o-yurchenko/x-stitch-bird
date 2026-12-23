"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { useCopyCode } from "../common/useCopyCode";
import { cx } from "../common/widgets";
import { useChoice } from "../hooks/useChoice";
import s from "./colourPanel.module.css";
import { IconButton, motion, Preview } from "../kit";
import { panelStyles } from "../common/materialsStyles";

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
 * The frame of a colour's (or fabric's) panel (SPEC §15.57): on a wide screen a column beside the list; narrower
 * (`sheet`), a sheet from the bottom that slides away on ✕ or Escape. Another item fades its content in.
 */
export function PanelShell({ sheet, label, bodyKey, onClose, testId, children }: { sheet: boolean; label: string; bodyKey: string; onClose: () => void; testId: string; children: React.ReactNode }) {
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

/** A pattern that uses the colour (or the special stitch): its picture, name and size — opens it in the editor. */
export function PatternRow({ p, preview }: { p: PatternSummary; preview: (p: PatternSummary) => Promise<string | null> }) {
  const t = useTranslations("threadsPage");
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void preview(p).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [p, preview]);
  return (
    <li>
      <Link className={panelStyles.pattern} href={{ pathname: EDITOR, query: { open: p.id } }}>
        <Preview className={panelStyles.thumb} src={src} />
        <span className={panelStyles.patternText}>
          <b>{p.name}</b>
          <small>{t("patternSize", { w: p.w, h: p.h })}</small>
        </span>
        <span className={panelStyles.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}
