"use client";

import { useTranslations } from "next-intl";
import { LIMITS } from "@/core/calculator/fabric";
import { NumberSetting } from "../common/base";
import { sideStyles } from "../common/sideStyles";
import { useFormat } from "../common/useFormat";
import { Button, NumberField, Select, Switch } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { GridPanelVM } from "./useGridPanel";

export function GridPanelView({ set, size, cut, grid, w, h, setMargin, setGrid, resize, extend, crop }: GridPanelVM) {
  const t = useTranslations("fabric");
  const fmt = useFormat(), cm = (n: number) => fmt.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), inch = (n: number) => fmt.number(n / 2.54, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  return (
    <Section id="grid" title={t("gridHeading")}>
      <div className={sideStyles.group} data-testid="fabric-sizes">
        <h4 className={sideStyles.groupTitle}>{t("sizeGroup")}</h4>
        <div className={s.prowNote}>{t.rich("design", { w: cm(size.design.w), h: cm(size.design.h), wi: inch(size.design.w), hi: inch(size.design.h), b })}</div>
        {cut ? (
          <>
            <NumberSetting label={t("margins")} unit={t("cmEachSide")} value={set.margin} step={0.5} limits={LIMITS.margin} testId="margin"
              onChange={setMargin} />
            <div className={s.prowNote}>{t.rich("cutFabric", { w: cm(size.cut.w), h: cm(size.cut.h), wi: inch(size.cut.w), hi: inch(size.cut.h), b })}</div>
          </>
        ) : (
          <div className={s.prowNote}>{t.rich("blank", { w: size.holes.w, h: size.holes.h, b })}</div>
        )}
      </div>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("gridSize")}</h4>
        <div className={s.prow}>{t.rich("grid", { w: w, h, b })}</div>
        {/* everything that changes the size lives here (SPEC §15.32) */}
        <div className={s.buttons} role="group" aria-label={t("gridSize")}>
          <Button size="sm" onClick={resize}>{t("resize")}</Button>
          <Button size="sm" onClick={extend}>{t("extend")}</Button>
          <Button size="sm" onClick={crop}>{t("crop")}</Button>
        </div>
      </div>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("numbering")}</h4>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("firstColumn")}</span>
          <NumberField value={grid.x0} disabled={grid.fromCentre} onChange={(v) => setGrid({ x0: Number(v) || 0 })} />
        </label>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("firstRow")}</span>
          <NumberField value={grid.y0} disabled={grid.fromCentre} onChange={(v) => setGrid({ y0: Number(v) || 0 })} />
        </label>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("labelEvery")}</span>
          <Select style={{ maxWidth: 96 }} value={grid.label} onChange={(v) => setGrid({ label: Number(v) as typeof grid.label })}>
            <option value={10}>10</option>
            <option value={5}>5</option>
          </Select>
        </label>
        <Switch onChange={(v) => setGrid({ fromCentre: v })} checked={grid.fromCentre}>
          {t("fromCentre")}
        </Switch>
      </div>
    </Section>
  );
}
