"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { closeness } from "@/core/catalog/colourInfo";
import { DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { colourNameIn, fabricEntry, fabricTitle, type Fabric, type lookAlikes } from "@/core/fabrics/fabrics";
import { cx, ui } from "../common/widgets";
import { CopyCode } from "../common/MaterialPanel";
import { Button, MatchMeter, Swatch } from "../kit";
import { panelStyles } from "../common/materialsStyles";

/* A fabric's own parts of its panel (`FabricCard` puts them in their places). */

/** Its colour's name and article number (copied when clicked), then its type and count. */
export function FabricFactsView({ f, name, facts }: { f: Fabric; name: string; facts: string }) {
  const t = useTranslations("fabricsPage");
  return (
    <>
      <p className={panelStyles.name}>
        {name}
        {f.article && <>{name ? " · " : ""}<CopyCode text={f.article} show={t("article", { n: f.article })} /></>}
      </p>
      <p className={panelStyles.facts}><span>{facts}</span></p>
    </>
  );
}

/** What's folded under "more": the DMC it looks like, then this colour in other fabrics — exact, then similar. */
export function FabricMoreView({ f, alikes, onPick }: { f: Fabric; alikes: ReturnType<typeof lookAlikes>; onPick: (f: Fabric) => void }) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const locale = useLocale();
  if (!f.look) return null;
  const chip = (x: Fabric, meter: React.ReactNode) => {
    const name = x.colourName && x.colourName !== x.code ? ` ${colourNameIn(x, locale)}` : "";
    return (
      <button key={x.id} type="button" className={panelStyles.chip} onClick={() => onPick(x)} title={`${fabricTitle(x)}${name}`}>
        <Swatch size={22} hex={fabricEntry(x).hex} unknown={!x.look} />
        <span className={panelStyles.chipText}>
          <b>{x.maker} {x.line}</b>
          <small>{t("ct", { n: x.count })} · {x.code}{name}</small>
        </span>
        {meter}
      </button>
    );
  };

  return (
    <div className={panelStyles.foldStack}>
      <section className={panelStyles.section} data-testid="fabric-look">
        <h3>{t("looksLike")}{"dmc" in f.look && f.look.dmc.length > 1 && <span className={panelStyles.h3Note}> · {t("blend")}</span>}</h3>
        {"hex" in f.look ? (
          <p className={ui.hint}>{t("lookOwn", { hex: f.look.hex })}</p>
        ) : (
          <div className={panelStyles.chips}>
            {f.look.dmc.map((code) => {
              const d = DMC_BY_CODE.get(code);
              return (
                <span key={code} className={cx(panelStyles.chip, panelStyles.still)}>
                  <Swatch size={22} hex={d?.hex} />
                  <span className={panelStyles.chipText}>
                    <b>DMC {dmcLabel(code)}</b>
                    <small>{d?.name}</small>
                  </span>
                </span>
              );
            })}
          </div>
        )}
        {!f.own && !f.checked && <p className={cx(ui.hint, panelStyles.notes)}>{t("notChecked")}</p>}
      </section>

      <section className={panelStyles.section} data-testid="fabric-same-colour">
        <h3>{t("sameColour")}</h3>
        {!alikes.exact.length && !alikes.similar.length ? <p className={ui.hint}>{t("noSameColour")}</p> : (
          <div className={panelStyles.matchGroups}>
            {alikes.exact.length > 0 && (
              <Matches title={t("exactMatch")} testId="fabric-exact" items={alikes.exact.map((x) => chip(x, <MatchMeter level="chart" label={t("exactMatch")} />))} />
            )}
            {alikes.similar.length > 0 && (
              <Matches title={t("similarMatch")} testId="fabric-similar" items={alikes.similar.map(({ fabric: x, d }) => chip(x, <MatchMeter level={LEVEL[closeness(d)]} label={tt(`close_${closeness(d)}`)} />))} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

const LEVEL = { veryClose: 3, close: 2, rough: 1 } as const;
/** How many matches show before "Show all". */
const FEW = 6;

/** One group of matches under its small heading: the first few, the rest on asking. */
function Matches({ title, items, testId }: { title: string; items: React.ReactNode[]; testId: string }) {
  const t = useTranslations("fabricsPage");
  const [all, setAll] = useState(false);
  return (
    <div data-testid={testId}>
      <h4 className={panelStyles.subhead}>{title}</h4>
      <div className={cx(panelStyles.chips, panelStyles.oneColumn)}>{all ? items : items.slice(0, FEW)}</div>
      {!all && items.length > FEW && <Button variant="ghost" size="sm" className={panelStyles.showAll} onClick={() => setAll(true)}>{t("showAll", { n: items.length })}</Button>}
    </div>
  );
}
