"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LIMITS } from "@/core/calculator/fabric";
import { BaseSwitch, CountSelect, NumberSetting, useCountLabel } from "../common/base";
import { cx } from "../common/widgets";
import { Button, Check, Choice, Tabs } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { FabricMode, FabricPanelVM } from "./useFabricPanel";

export function FabricPanelView({ set, real, mode, choose, count, colour, clear, setClear, setBase, setCount, setThickness, setColour, pick, picker }: Omit<FabricPanelVM, "picking"> & { picker: ReactNode }) {
  const t = useTranslations("fabric");
  const tf = useTranslations("fabricsPage");
  const countLabel = useCountLabel();
  return (
    <Section id="fabric">
      <Group>
        <Tabs<FabricMode> wide label={t("fabricKind")} testId="fabric-mode" value={mode} onChange={choose}
          options={[{ value: "generic", label: t("generic"), testId: "fabric-generic" }, { value: "catalogue", label: t("catalogue"), testId: "fabric-catalogue" }]} />
        {real ? (
          <>
            <div className={s.row} data-testid="real-fabric">
              <span className={s.fabricSwatch} style={{ background: colour }} aria-hidden />
              <div className={s.words}>
                <b className={s.fabricName}>{real.name}</b>
                <div className={s.note} data-testid="real-fabric-count">{t("countIs", { count: countLabel(count) })}</div>
              </div>
              <Button size="sm" onClick={pick} testId="real-fabric-pick">{tf("change")}</Button>
            </div>
          </>
        ) : (
          <div className={s.settings}>
            <Choice label={t("base")} group className={s.setting}><BaseSwitch value={set.base} onChange={setBase} /></Choice>
            <Choice label={t("count")} className={cx(s.setting, s.field)}><CountSelect value={count} onChange={setCount} /></Choice>
            <NumberSetting className={cx(s.setting, s.field)} label={t("thickness")} unit={t("mm")} value={set.thickness} step={0.1} limits={LIMITS.thickness} testId="thickness"
              onChange={setThickness} />
            <Choice label={t("colour")} group className={s.setting}><div className={s.clothColour}><Check checked={clear} onChange={setClear} testId="fabric-clear">{t("clear")}</Check><input type="color" disabled={clear} aria-label={t("colour")} className={s.colourSwatch} value={colour} onChange={(e) => setColour(e.target.value)} /></div></Choice>
          </div>
        )}
      </Group>
      {picker}
    </Section>
  );
}
