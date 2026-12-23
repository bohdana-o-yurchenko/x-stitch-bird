"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { closeness } from "@/core/catalog/colourInfo";
import { DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { articleName, colourNameIn, fabricEntry, lookAlikes, lookHex, type Fabric, fabricTitle } from "@/core/fabrics/fabrics";
import { cx, ui } from "../common/widgets";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { CopyCode, MoreFold, PanelShell, PatternRow } from "../threads/ColourPanel";
import { Button, MatchMeter, RowsSkeleton, Tag, Swatch, unknownSwatchClass } from "../kit";
import { panelStyles } from "../common/materialsStyles";

/**
 * One fabric (SPEC §15.69), beside the list or as a sheet: its swatch (drawn through DMC), maker, fabric, count,
 * article number (for ordering); the DMC it looks like; this colour in other fabrics — the exact ones (the same DMC) and
 * similar ones, each can be picked. `extra`: what other features add (the stash's amounts).
 */
export function FabricPanel({ fabric, sheet, all, uses, preview, projects, onPick, onClose, onDuplicate, onEdit, onDelete, extra }: {
  fabric: Fabric;
  sheet: boolean;
  /** Every fabric of the page (catalogue and own), for the related ones. */
  all: readonly Fabric[];
  /** Which designs are set to each fabric (null: not read yet). */
  uses: Map<string, PatternSummary[]> | null;
  preview: (p: PatternSummary) => Promise<string | null>;
  /** The projects it's on (SPEC §15.78), stitching (§15.79): shown instead of the designs. */
  projects?: React.ReactNode;
  onPick: (f: Fabric) => void;
  onClose: () => void;
  onDuplicate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  extra?: React.ReactNode;
}) {
  const t = useTranslations("fabricsPage");
  const locale = useLocale();
  const f = fabric, hex = lookHex(f.look), name = f.colourName && f.colourName !== f.code ? colourNameIn(f, locale) : "";
  const tt = useTranslations("threadsPage");
  const facts = [t(`type_${f.type}`), t("perCm", { ct: f.count, cm: Math.round((f.count / 2.54) * 10) / 10 })].join(" · ");

  const patterns = uses?.get(f.id) ?? [];
  const alikes = useMemo(() => lookAlikes(f, all), [f, all]);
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
    <PanelShell sheet={sheet} label={`${articleName(f)} ${f.code}`} bodyKey={f.id} onClose={onClose} testId="fabric-panel">
      <div className={cx(panelStyles.swatch, !hex && unknownSwatchClass)} style={{ backgroundColor: fabricEntry(f).hex }} />
      <div className={panelStyles.head}>
        <h2>
          <CopyCode text={fabricTitle(f)} />
          {f.own && <span className={panelStyles.yours}>{t("yours")}</span>}
          {f.discontinued && <Tag testId="fabric-discontinued">{t("discontinued")}</Tag>}
        </h2>
        <p className={panelStyles.name}>
          {name}
          {f.article && <>{name ? " · " : ""}<CopyCode text={f.article} show={t("article", { n: f.article })} /></>}
        </p>
        <p className={panelStyles.facts}><span>{facts}</span></p>
      </div>

      <div className={panelStyles.actions}>
        {onEdit && <Button size="sm" onClick={onEdit}>{t("change")}</Button>}
        <Button size="sm" onClick={onDuplicate}>{t("duplicate")}</Button>
        {onDelete && <Button variant="ghost" size="sm" className={panelStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
      </div>
      {extra}

      {f.look && (
        <MoreFold title={t("moreAbout")} testId="fabric-more">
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
        </MoreFold>
      )}
      {!f.look && <p className={ui.hint}>{t("lookUnknown")}</p>}
      <section className={panelStyles.section} data-testid="fabric-patterns">
        <h3>{projects ? tt("inProjects") : tt("inPatterns")}</h3>
        {projects ? projects : (
          <Async data={uses && patterns} skeleton={<RowsSkeleton rows={3} thumb={44} height={56} />}
            isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{tt("notInPatterns")}</p>}>
            {(patterns) => <ul className={panelStyles.patterns}>{patterns.map((p) => <PatternRow key={p.id} p={p} preview={preview} />)}</ul>}
          </Async>
        )}
      </section>
    </PanelShell>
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
