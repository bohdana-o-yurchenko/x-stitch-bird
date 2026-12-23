"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { PatternSummary } from "@/editor/types";
import { BEAD_CATALOGUES, THREAD_CATALOGUES, closeness, type Closeness, familyOf, flossFor, inOtherBrands, seriesOf, shades, similar as similarIn, type Match } from "@/core/catalog/colourInfo";
import { copyText } from "@/platform/files";
import { cx, ui } from "../common/widgets";
import type { Item } from "@/core/catalog/inventoryView";
import s from "./colourPanel.module.css";
import { CopyCode, MoreFold, PanelShell, PatternRow } from "./PanelParts";

import { Button, MatchMeter, RowsSkeleton, Swatch } from "../kit";
import { Async } from "../common/Async";
import { shownName } from "@/core/labels/colourLabel";
import { panelStyles } from "../common/materialsStyles";

/**
 * One colour (SPEC §15.57): on a wide screen a column of its own beside the list, always there; narrower, a sheet
 * from the bottom (`sheet`) that can be closed. Its swatch and numbers, the same colour in the other brands, its
 * shades lighter and darker, similar ones of its brand, and the patterns that use it. Every colour named here can be
 * picked — the panel moves to it (a short fade, nothing else moves).
 */
export function ColourPanelView({ item, sheet, pool, uses, preview, onPick, onClose, onDuplicate, onEdit, onDelete, extra, projects }: {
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
    <button key={x.id} type="button" className={panelStyles.chip} onClick={() => onPick(x)} title={`${x.brand} ${x.code} — ${x.name}`}>
      <Swatch size={22} hex={x.hex} round={x.kind === "bead"} />
      <span className={panelStyles.chipText}>
        <b>{x.code}</b>
        <small>{x.brand}</small>
      </span>
      {tag}
    </button>
  );

  return (
    <PanelShell sheet={sheet} label={`${e.brand} ${e.code}`} bodyKey={e.id} onClose={onClose} testId="colour-panel">
      <div className={cx(panelStyles.swatch, bead && panelStyles.round)} style={{ background: e.hex }} />
      <div className={panelStyles.head}>
        <h2>
          <CopyCode text={`${e.brand} ${e.code}`} />
          {item.own && <span className={panelStyles.yours}>{t("yours")}</span>}
        </h2>
        {shownName(e) && <p className={panelStyles.name}>{e.name}</p>}
        <p className={panelStyles.facts}>
          <button type="button" className={s.hex} onClick={() => void copyText(e.hex).then((ok) => setCopied(ok ? e.id : null))} title={t("copyHex")}>{copied === e.id ? t("copied") : e.hex}</button>
          <span>{facts}</span>
        </p>
      </div>
      <div className={panelStyles.actions}>
        {onEdit && <Button size="sm" onClick={onEdit}>{t("change")}</Button>}
        <Button size="sm" onClick={onDuplicate}>{t("duplicate")}</Button>
        {onDelete && <Button variant="ghost" size="sm" className={panelStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
      </div>

      {extra}

      {(others.length > 0 || ladder.length > 1 || similar.close.length > 0 || similar.alone) && (
        <MoreFold title={t("moreAbout")} testId="colour-more">
      {others.length > 0 && (
        <section className={panelStyles.section} data-testid="colour-other-brands">
          <h3>{bead ? t("matches") : t("inOtherBrands")}</h3>
          <div className={panelStyles.chips}>{others.map((m) => chip(m.entry, near(m.how === "chart" ? "chart" : closeness(m.d))))}</div>
        </section>
      )}
      {ladder.length > 1 && (
        <section className={panelStyles.section}>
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
        <section className={panelStyles.section} data-testid="colour-similar">
          <h3>{t("similarIn", { brand: e.brand })}</h3>
          {/* only colours that look close, said how close; none: said so, with the one nearest */}
          {!similar.close.length && <p className={cx(ui.hint, s.alone)}>{t("nothingClose", { brand: e.brand })}</p>}
          <div className={panelStyles.chips}>{(similar.close.length ? similar.close : [similar.alone!]).map((x) => chip(x.entry, near(closeness(x.d))))}</div>
        </section>
      )}
        </MoreFold>
      )}
      <section className={panelStyles.section} data-testid="colour-patterns">
        <h3>{projects ? t("inProjects") : t("inPatterns")}</h3>
        {projects ? projects : (
          <Async data={uses && patterns} skeleton={<RowsSkeleton rows={3} thumb={44} height={56} />}
            isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{t("notInPatterns")}</p>}>
            {(patterns) => <ul className={panelStyles.patterns}>{patterns.map((p) => <PatternRow key={p.id} p={p} preview={preview} />)}</ul>}
          </Async>
        )}
      </section>
    </PanelShell>
  );
}

