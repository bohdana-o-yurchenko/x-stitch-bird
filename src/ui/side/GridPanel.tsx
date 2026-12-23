"use client";

import { BASES, calcSettings, fabricSizes, LIMITS } from "@/core/calculator/fabric";
import { Section } from "./Section";
import { useTranslations } from "next-intl";

import { useCommand, useEditorState } from "../hooks/editor";
import { NumberSetting } from "../common/base";
import s from "./side.module.css";
import { Button, NumberField, Select, Switch } from "../kit";
import { useFormat } from "../common/useFormat";
import { sideStyles } from "../common/sideStyles";

/**
 * Grid & size (SPEC §7.3, §15.32, §15.67): the design's size and, on fabric, the margins and what to cut (on a blank:
 * the holes it needs); the grid and everything that changes it; numbering. What it's stitched on is in Fabric.
 */
export function GridPanel() {
  const t = useTranslations("fabric");
  const run = useCommand();
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const set = calcSettings(p), size = fabricSizes(p), base = BASES[set.base];
  const fmt = useFormat(), cm = (n: number) => fmt.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), inch = (n: number) => fmt.number(n / 2.54, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  const grid = p.grid;
  return (
    <Section id="grid" title={t("gridHeading")}>
      <div className={sideStyles.group} data-testid="fabric-sizes">
        <h4 className={sideStyles.groupTitle}>{t("sizeGroup")}</h4>
        <div className={s.prowNote}>{t.rich("design", { w: cm(size.design.w), h: cm(size.design.h), wi: inch(size.design.w), hi: inch(size.design.h), b })}</div>
        {base.cut ? (
          <>
            <NumberSetting label={t("margins")} unit={t("cmEachSide")} value={set.margin} step={0.5} limits={LIMITS.margin} testId="margin"
              onChange={(margin) => run("pattern.setFabric", { margin })} />
            <div className={s.prowNote}>{t.rich("cutFabric", { w: cm(size.cut.w), h: cm(size.cut.h), wi: inch(size.cut.w), hi: inch(size.cut.h), b })}</div>
          </>
        ) : (
          <div className={s.prowNote}>{t.rich("blank", { w: size.holes.w, h: size.holes.h, b })}</div>
        )}
      </div>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("gridSize")}</h4>
        <div className={s.prow}>{t.rich("grid", { w: p.w, h: p.h, b })}</div>
        {/* everything that changes the size lives here (SPEC §15.32) */}
        <div className={s.buttons} role="group" aria-label={t("gridSize")}>
          <Button size="sm" onClick={() => run("pattern.requestResize")}>{t("resize")}</Button>
          <Button size="sm" onClick={() => run("transform.requestExtend")}>{t("extend")}</Button>
          <Button size="sm" onClick={() => run("transform.crop")}>{t("crop")}</Button>
        </div>
      </div>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("numbering")}</h4>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("firstColumn")}</span>
          <NumberField value={grid.x0} disabled={grid.fromCentre} onChange={(v) => run("pattern.setGrid", { ...grid, x0: Number(v) || 0 })} />
        </label>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("firstRow")}</span>
          <NumberField value={grid.y0} disabled={grid.fromCentre} onChange={(v) => run("pattern.setGrid", { ...grid, y0: Number(v) || 0 })} />
        </label>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("labelEvery")}</span>
          <Select style={{ maxWidth: 96 }} value={grid.label} onChange={(v) => run("pattern.setGrid", { ...grid, label: Number(v) })}>
            <option value={10}>10</option>
            <option value={5}>5</option>
          </Select>
        </label>
        <Switch onChange={(v) => run("pattern.setGrid", { ...grid, fromCentre: v })} checked={grid.fromCentre}>
          {t("fromCentre")}
        </Switch>
      </div>
    </Section>
  );
}
