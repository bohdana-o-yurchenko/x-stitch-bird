"use client";

import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { closeness, type Closeness, type Match, type similar as similarIn } from "@/core/catalog/colourInfo";
import { cx } from "../common/widgets";
import { CopyCode } from "../common/CopyCode";
import { MaterialGroup } from "../common/MaterialPanel";
import s from "./colourPanel.module.css";
import { PickList, Swatch, type PickRow } from "../kit";
import { MATCH_LEVEL } from "../common/matchLevel";

/* A colour's own parts of its panel (`ColourCard` puts them in their places). */

/** Its hex (copied when pressed) and the rest said of it. */
export function ColourFactsView({ e, facts }: { e: ColorEntry; facts: string }) {
  const t = useTranslations("threadsPage");
  return <><CopyCode text={e.hex} say={t("copyHexRgb", { rgb: e.rgb.join(", ") })} />, {facts}</>;
}

/** What's folded under "more": the same colour in the other brands, lighter and darker, similar ones of its brand. */
export function ColourMoreView({ e, others, ladder, similar, onPick }: { e: ColorEntry; others: Match[]; ladder: readonly ColorEntry[]; similar: ReturnType<typeof similarIn>; onPick: (e: ColorEntry) => void }) {
  const t = useTranslations("threadsPage");
  const bead = e.kind === "bead";
  const list = (label: string, found: readonly { entry: ColorEntry; how: Closeness | "chart" }[]) => (
    <PickList look="match" testId="colour-match" label={label} onPick={(id) => onPick(found.find((x) => x.entry.id === id)!.entry)}
      rows={found.map(({ entry: x, how }): PickRow => ({
        id: x.id, sample: <Swatch hex={x.hex} round={x.kind === "bead"} />, code: x.code, sub: x.brand,
        level: how === "chart" ? "chart" : MATCH_LEVEL[how], levelLabel: how === "chart" ? t("how_chart") : t(`close_${how}`),
      }))} />
  );
  const near = similar.close.length ? similar.close : similar.alone ? [similar.alone] : [];
  return (
    <>
      {others.length > 0 && (
        <MaterialGroup title={t(bead ? "matches" : "inOtherBrands")} testId="colour-other-brands">
          {list(t(bead ? "matches" : "inOtherBrands"), others.map((m) => ({ entry: m.entry, how: m.how === "chart" ? "chart" : closeness(m.d) })))}
        </MaterialGroup>
      )}
      {ladder.length > 1 && (
        <MaterialGroup title={t("shades")}>
          <div className={s.ladder} data-testid="colour-shades">
            {ladder.map((x) => (
              <button key={x.id} type="button" data-testid="colour-step" className={cx(s.step, x.id === e.id && s.here)} style={{ background: x.hex, color: x.ink }} onClick={() => onPick(x)} title={`${x.brand} ${x.code} — ${x.name}`} aria-label={`${x.brand} ${x.code}`} aria-current={x.id === e.id || undefined}>{x.code}</button>
            ))}
          </div>
        </MaterialGroup>
      )}
      {near.length > 0 && (
        <MaterialGroup title={t("similarIn", { brand: e.brand })} testId="colour-similar">
          {/* only colours that look close, said how close; none: said so, with the one nearest */}
          {!similar.close.length && <p className={s.alone}>{t("nothingClose", { brand: e.brand })}</p>}
          {list(t("similarIn", { brand: e.brand }), near.map((x) => ({ entry: x.entry, how: closeness(x.d) })))}
        </MaterialGroup>
      )}
    </>
  );
}
