"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { PatternSummary } from "@/editor/types";
import { BEAD_CATALOGUES, THREAD_CATALOGUES, closeness, type Closeness, familyOf, flossFor, inOtherBrands, seriesOf, shades, similar as similarIn, type Match } from "@/core/catalog/colourInfo";
import { EDITOR, Link } from "@/i18n/navigation";
import { copyText } from "@/platform/files";
import { showToast } from "../common/PageToast";
import { cx, ui } from "../common/widgets";
import type { Item } from "./inventoryView";
import { useChoice } from "./useChoice";
import s from "./colourPanel.module.css";
import { Button, IconButton, MatchMeter, motion, Preview, RowsSkeleton } from "../kit";
import { Async } from "../common/Async";

/**
 * One colour (SPEC §15.57): on a wide screen a column of its own beside the list, always there; narrower, a sheet
 * from the bottom (`sheet`) that can be closed. Its swatch and numbers, the same colour in the other brands, its
 * shades lighter and darker, similar ones of its brand, and the patterns that use it. Every colour named here can be
 * picked — the panel moves to it (a short fade, nothing else moves).
 */
export function ColourPanel({ item, sheet, pool, uses, preview, onPick, onClose, onDuplicate, onEdit, onDelete, extra, projects }: {
  item: Item;
  sheet: boolean;
  /** The colours of its brand (the catalogue's and your own), for similar ones and shades. */
  pool: readonly ColorEntry[];
  /** Patterns by colour id; null while they're read. */
  uses: Map<string, PatternSummary[]> | null;
  /** A pattern's picture (a link or data: URL), or null. */
  preview: (p: PatternSummary) => Promise<string | null>;
  onPick: (e: ColorEntry) => void;
  onClose: () => void;
  onDuplicate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** What other features add under the actions (the stash). */
  extra?: React.ReactNode;
  /** The projects it's in (SPEC §15.78), stitching (§15.79): shown instead of the patterns.  */
  projects?: React.ReactNode;
}) {
  const t = useTranslations("threadsPage");
  const e = item.entry, bead = e.kind === "bead";
  /** The colour just copied (its hex): said on the button till another colour shows. */
  const [copied, setCopied] = useState<string | null>(null);

  const others: Match[] = bead ? [flossFor(e), ...inOtherBrands(e, BEAD_CATALOGUES)].filter((m): m is Match => !!m) : inOtherBrands(e, THREAD_CATALOGUES);
  const similar = similarIn(e, pool);
  const ladder = shades(e, pool);
  const patterns = uses?.get(e.id) ?? [];
  const series = bead ? seriesOf(e) : null;
  const facts = [t(`family_${familyOf(e)}`), series, e.pack ? t("perPack", { n: e.pack }) : null, `RGB ${e.rgb.join(", ")}`].filter(Boolean).join(" · ");

  const LEVEL = { veryClose: 3, close: 2, rough: 1 } as const;
  /** How close a colour is: a meter, its words in the tooltip. */
  const near = (how: Closeness | "chart") => <MatchMeter level={how === "chart" ? "chart" : LEVEL[how]} label={how === "chart" ? t("how_chart") : t(`close_${how}`)} />;
  const chip = (x: ColorEntry, tag?: React.ReactNode) => (
    <button key={x.id} type="button" className={s.chip} onClick={() => onPick(x)} title={`${x.brand} ${x.code} — ${x.name}`}>
      <span className={cx(s.dot, x.kind === "bead" && s.round)} style={{ background: x.hex }} />
      <span className={s.chipText}>
        <b>{x.code}</b>
        <small>{x.brand}</small>
      </span>
      {tag}
    </button>
  );

  return (
    <PanelShell sheet={sheet} label={`${e.brand} ${e.code}`} bodyKey={e.id} onClose={onClose} testId="colour-panel">
      <div className={cx(s.swatch, bead && s.round)} style={{ background: e.hex }} />
      <div className={s.head}>
        <h2>
          <CopyCode text={`${e.brand} ${e.code}`} />
          {item.own && <span className={s.yours}>{t("yours")}</span>}
        </h2>
        {e.name && e.name !== e.code && <p className={s.name}>{e.name}</p>}
        <p className={s.facts}>
          <button type="button" className={s.hex} onClick={() => void copyText(e.hex).then((ok) => setCopied(ok ? e.id : null))} title={t("copyHex")}>{copied === e.id ? t("copied") : e.hex}</button>
          <span>{facts}</span>
        </p>
      </div>
      <div className={s.actions}>
        {onEdit && <Button size="sm" onClick={onEdit}>{t("change")}</Button>}
        <Button size="sm" onClick={onDuplicate}>{t("duplicate")}</Button>
        {onDelete && <Button variant="ghost" size="sm" className={s.delete} onClick={onDelete}>{t("delete")}</Button>}
      </div>

      {extra}

      {(others.length > 0 || ladder.length > 1 || similar.close.length > 0 || similar.alone) && (
        <MoreFold title={t("moreAbout")} testId="colour-more">
      {others.length > 0 && (
        <section className={s.section} data-testid="colour-other-brands">
          <h3>{bead ? t("matches") : t("inOtherBrands")}</h3>
          <div className={s.chips}>{others.map((m) => chip(m.entry, near(m.how === "chart" ? "chart" : closeness(m.d))))}</div>
        </section>
      )}
      {ladder.length > 1 && (
        <section className={s.section}>
          <h3>{t("shades")}</h3>
          <div className={s.ladder} data-testid="colour-shades">
            {ladder.map((x) => (
              <button key={x.id} type="button" className={cx(s.step, x.id === e.id && s.here)} style={{ background: x.hex }} onClick={() => onPick(x)} title={`${x.brand} ${x.code} — ${x.name}`} aria-label={`${x.brand} ${x.code}`} aria-current={x.id === e.id || undefined}>
                <span style={{ color: x.ink }}>{x.code}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {(similar.close.length > 0 || similar.alone) && (
        <section className={s.section} data-testid="colour-similar">
          <h3>{t("similarIn", { brand: e.brand })}</h3>
          {/* only colours that look close, said how close; none: said so, with the one nearest */}
          {!similar.close.length && <p className={cx(ui.hint, s.alone)}>{t("nothingClose", { brand: e.brand })}</p>}
          <div className={s.chips}>{(similar.close.length ? similar.close : [similar.alone!]).map((x) => chip(x.entry, near(closeness(x.d))))}</div>
        </section>
      )}
        </MoreFold>
      )}
      <section className={s.section} data-testid="colour-patterns">
        <h3>{projects ? t("inProjects") : t("inPatterns")}</h3>
        {projects ? projects : (
          <Async data={uses && patterns} skeleton={<RowsSkeleton rows={3} thumb={44} height={56} />}
            isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{t("notInPatterns")}</p>}>
            {(patterns) => <ul className={s.patterns}>{patterns.map((p) => <PatternRow key={p.id} p={p} preview={preview} />)}</ul>}
          </Async>
        )}
      </section>
    </PanelShell>
  );
}

/**
 * What's good to know but not the main thing (SPEC §15.79): a colour's equivalents, shades and similar ones (a fabric's
 * look and other colours) — folded under one line, closed at first; open or closed is kept in this browser. Opening
 * and closing slide, as the series under a brand do.
 */
export function MoreFold({ title, testId, children }: { title: string; testId?: string; children: React.ReactNode }) {
  const [open, setOpen] = useChoice("colourMore", ["closed", "open"] as const, "closed");
  const on = open === "open";
  return (
    <section className={cx(s.section, s.more)} data-testid={testId}>
      <button type="button" className={s.moreHead} aria-expanded={on} onClick={() => setOpen(on ? "closed" : "open")} data-testid={testId ? `${testId}-toggle` : undefined}>
        <span className={cx(s.moreArrow, on && s.moreArrowOn)} aria-hidden>▸</span>
        {title}
      </button>
      <div className={cx(s.moreFold, on && s.moreFoldOpen)} inert={!on}>
        <div className={s.moreBody}>{children}</div>
      </div>
    </section>
  );
}

/** A code that copies itself when clicked (as the precise colour does): says so for a moment. */
export function CopyCode({ text, show = text }: { text: string; show?: string }) {
  const t = useTranslations("projectsPage");
  return <button type="button" className={s.copyCode} title={t("copyCode", { code: text })} onClick={() => void copyText(text).then((ok) => ok && showToast(t("codeCopied", { code: text })))} data-testid="copy-code">{show}</button>;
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
    <aside className={cx(s.panel, sheet ? s.sheet : s.column, closing && motion.riseOut)} aria-label={label} data-testid={testId}>
      {sheet && <IconButton label={t("close")} className={s.close} onClick={close}>✕</IconButton>}
      <div key={bodyKey} className={s.body}>{children}</div>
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
      <Link className={s.pattern} href={{ pathname: EDITOR, query: { open: p.id } }}>
        <Preview className={s.thumb} src={src} />
        <span className={s.patternText}>
          <b>{p.name}</b>
          <small>{t("patternSize", { w: p.w, h: p.h })}</small>
        </span>
        <span className={s.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}
