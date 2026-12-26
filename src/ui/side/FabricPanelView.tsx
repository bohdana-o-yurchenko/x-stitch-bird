"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LIMITS } from "@/core/calculator/fabric";
import { BaseSwitch, CountSelect, NumberSetting, useCountLabel } from "../common/base";
import { sideStyles } from "../common/sideStyles";
import { Button, Choice, Tabs } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { FabricMode, FabricPanelVM } from "./useFabricPanel";

export function FabricPanelView({ set, real, mode, choose, count, colour, setBase, setCount, setThickness, setColour, pick, picker }: Omit<FabricPanelVM, "picking"> & { picker: ReactNode }) {
  const t = useTranslations("fabric");
  const tf = useTranslations("fabricsPage");
  const countLabel = useCountLabel();
  return (
    <Section id="fabric" title={t("fabricHeading")}>
      <div className={sideStyles.group}>
        <Tabs<FabricMode> wide label={t("fabricKind")} testId="fabric-mode" value={mode} onChange={choose}
          options={[{ value: "generic", label: t("generic"), testId: "fabric-generic" }, { value: "catalogue", label: t("catalogue"), testId: "fabric-catalogue" }]} />
        {real ? (
          <>
            <div className={s.prow} data-testid="real-fabric">
              <span className={s.fabricSwatch} style={{ background: colour }} aria-hidden />
              <b className={s.fabricName}>{real.name}</b>
            </div>
            <div className={s.prowNote} data-testid="real-fabric-count">{t("countIs", { count: countLabel(count) })}</div>
            <div className={s.buttons}>
              <Button size="sm" onClick={pick} testId="real-fabric-pick">{tf("change")}</Button>
            </div>
          </>
        ) : (
          <>
            <Choice label={t("base")} group><BaseSwitch value={set.base} onChange={setBase} /></Choice>
            <Choice label={t("count")}><CountSelect value={count} onChange={setCount} /></Choice>
            <NumberSetting label={t("thickness")} unit={t("mm")} value={set.thickness} step={0.1} limits={LIMITS.thickness} testId="thickness"
              onChange={setThickness} />
            <Choice label={t("colour")} group><span><input type="color" aria-label={t("colour")} className={s.colourSwatch} value={colour} onChange={(e) => setColour(e.target.value)} /></span></Choice>
          </>
        )}
      </div>
      {picker}
    </Section>
  );
}
