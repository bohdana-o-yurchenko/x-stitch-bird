"use client";

import { useTranslations } from "next-intl";
import { LIMITS } from "@/core/calculator/fabric";
import { NumberSetting } from "../common/base";
import { useFormat } from "../common/useFormat";
import { cx } from "../common/widgets";
import { Button, Check, Choice, NumberField, Select } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { GridPanelVM } from "./useGridPanel";

const FIELD = cx(s.setting, s.field);

export function GridPanelView({ set, size, cut, grid, w, h, setMargin, setGrid, resize, extend, crop }: GridPanelVM) {
  const t = useTranslations("fabric");
  const fmt = useFormat(), cm = (n: number) => fmt.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), inch = (n: number) => fmt.number(n / 2.54, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  return (
    <Section id="grid">
      <Group testId="fabric-sizes">
        <div>
          <p className={s.lead}>{t.rich("sizeCm", { w: cm(size.design.w), h: cm(size.design.h), b })}</p>
          <p className={s.note}>{t("designInches", { w: inch(size.design.w), h: inch(size.design.h) })}</p>
          {!cut && <p className={s.note}>{t.rich("blank", { w: size.holes.w, h: size.holes.h, b })}</p>}
        </div>
      </Group>
      {cut && (
        <Group title={t("cut")} testId="fabric-cut">
          <div className={s.settings}>
            <p>{t.rich("sizeCm", { w: cm(size.cut.w), h: cm(size.cut.h), b })} <span className={s.muted}>{t("inches", { w: inch(size.cut.w), h: inch(size.cut.h) })}</span></p>
            <NumberSetting className={FIELD} label={t("margins")} name={t("marginsEachSide")} unit={t("cm")} value={set.margin} step={0.5} limits={LIMITS.margin} testId="margin" onChange={setMargin} />
          </div>
        </Group>
      )}
      <Group title={t("gridSize")}>
        <p>{t.rich("grid", { w, h, b })}</p>
        {/* everything that changes the size lives here (SPEC §15.32) */}
        <div className={cx(s.buttons, s.sizeButtons)} role="group" aria-label={t("gridSize")}>
          <Button size="sm" onClick={resize}>{t("resize")}</Button>
          <Button size="sm" onClick={extend}>{t("extend")}</Button>
          <Button size="sm" onClick={crop}>{t("crop")}</Button>
        </div>
      </Group>
      <Group title={t("numbering")}>
        <div className={s.settings}>
          <Choice label={t("firstColumn")} className={FIELD}>
            <NumberField value={grid.x0} disabled={grid.fromCentre} onChange={(v) => setGrid({ x0: Number(v) || 0 })} />
          </Choice>
          <Choice label={t("firstRow")} className={FIELD}>
            <NumberField value={grid.y0} disabled={grid.fromCentre} onChange={(v) => setGrid({ y0: Number(v) || 0 })} />
          </Choice>
          <Choice label={t("labelEvery")} className={FIELD}>
            <Select value={grid.label} onChange={(v) => setGrid({ label: Number(v) as typeof grid.label })}>
              <option value={10}>10</option>
              <option value={5}>5</option>
            </Select>
          </Choice>
          <Check kind="switch" onChange={(v) => setGrid({ fromCentre: v })} checked={grid.fromCentre}>
            {t("fromCentre")}
          </Check>
        </div>
      </Group>
    </Section>
  );
}
