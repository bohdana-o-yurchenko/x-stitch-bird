"use client";

import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { closeness, type Closeness, type Match, type similar as similarIn } from "@/core/catalog/colourInfo";
import { cx, ui } from "../common/widgets";
import s from "./colourPanel.module.css";
import { MatchMeter, Swatch } from "../kit";
import { shownName } from "@/core/labels/colourLabel";
import { panelStyles } from "../common/materialsStyles";

/* A colour's own parts of its panel (`ColourCard` puts them in their places). */

/** Its name, its hex (copied when clicked) and the rest said of it. */
export function ColourFactsView({ e, facts, copied, onCopyHex }: { e: ColorEntry; facts: string; copied: boolean; onCopyHex: () => void }) {
  const t = useTranslations("threadsPage");
  return (
    <>
      {shownName(e) && <p className={panelStyles.name}>{e.name}</p>}
      <p className={panelStyles.facts}>
        <button type="button" className={s.hex} onClick={onCopyHex} title={t("copyHex")}>{copied ? t("copied") : e.hex}</button>
        <span>{facts}</span>
      </p>
    </>
  );
}

/** What's folded under "more": the same colour in the other brands, lighter and darker, similar ones of its brand. */
export function ColourMoreView({ e, others, ladder, similar, onPick }: { e: ColorEntry; others: Match[]; ladder: readonly ColorEntry[]; similar: ReturnType<typeof similarIn>; onPick: (e: ColorEntry) => void }) {
  const t = useTranslations("threadsPage");
  const bead = e.kind === "bead";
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
    <>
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
    </>
  );
}
