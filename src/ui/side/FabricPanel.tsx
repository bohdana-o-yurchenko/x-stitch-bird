"use client";

import { calcSettings, LIMITS } from "@/core/calculator/fabric";
import { Section } from "./Section";
import { useTranslations } from "next-intl";

import { useCommand, useEditorState } from "../hooks/editor";
import { BaseSwitch, CountSelect, NumberSetting, useCountLabel } from "../common/base";
import { useState } from "react";
import { fabricName } from "@/core/fabrics/fabrics";
import { perInch } from "@/core/pattern/createPattern";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import s from "./side.module.css";
import { Button, ButtonGroup } from "../kit";
import { sideStyles } from "../common/sideStyles";

type Mode = "generic" | "catalogue";

/**
 * Fabric (SPEC §7.3, §15.67, §15.69): what it's stitched on — either a generic base (fabric, plastic or wood; its count,
 * thickness and colour) or a real fabric from the catalogue (its count and colour come with it). Never both.
 */
export function FabricPanel() {
  const t = useTranslations("fabric");
  const tf = useTranslations("fabricsPage");
  const run = useCommand();
  const countLabel = useCountLabel();
  const [picking, setPicking] = useState(false);
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const set = calcSettings(p);
  const ref = p.fabricRef;
  const mode: Mode = ref ? "catalogue" : "generic";
  const choose = (next: Mode) => {
    if (next === mode) return;
    // generic: the count and colour stay as the fabric had them; the catalogue: its fabric is picked first
    if (next === "generic") run("pattern.setFabric", { fabricRef: null });
    else setPicking(true);
  };
  return (
    <Section id="fabric" title={t("fabricHeading")}>
      <div className={sideStyles.group}>
        <ButtonGroup<Mode> look="pill" label={t("fabricKind")} testId="fabric-mode" value={mode} onChange={choose}
          options={[{ value: "generic", label: t("generic"), testId: "fabric-generic" }, { value: "catalogue", label: t("catalogue"), testId: "fabric-catalogue" }]} />
        {ref ? (
          <>
            <div className={s.prow} data-testid="real-fabric">
              <span className={s.fabricSwatch} style={{ background: p.fabric }} aria-hidden />
              <b className={s.fabricName}>{ref.name}</b>
            </div>
            <div className={s.prowNote} data-testid="real-fabric-count">{t("countIs", { count: countLabel(p.count) })}</div>
            <div className={s.buttons}>
              <Button size="sm" onClick={() => setPicking(true)} testId="real-fabric-pick">{tf("change")}</Button>
            </div>
          </>
        ) : (
          <>
            <div className={s.prow}>
              <span className={s.prowLabel}>{t("base")}</span>
              <BaseSwitch value={set.base} onChange={(next) => run("pattern.setFabric", { base: next })} />
            </div>
            <label className={s.prow}>
              <span className={s.prowLabel}>{t("count")}</span>
              <CountSelect value={p.count} onChange={(count) => run("pattern.setFabric", { count })} />
            </label>
            <NumberSetting label={t("thickness")} unit={t("mm")} value={set.thickness} step={0.1} limits={LIMITS.thickness} testId="thickness"
              onChange={(thickness) => run("pattern.setFabric", { thickness })} />
            <label className={s.prow}>
              <span className={s.prowLabel}>{t("colour")}</span>
              <input type="color" className={s.colourSwatch} value={p.fabric} onChange={(e) => run("pattern.setFabric", { fabric: e.target.value })} />
            </label>
          </>
        )}
      </div>
      {picking && (
        <FabricPickDialog
          count={perInch(p.count)}
          current={ref?.id}
          onClose={() => setPicking(false)}
          // a real fabric is fabric of its count and colour, of the usual thickness
          onPick={({ fabric, count, hex }) => run("pattern.setFabric", { base: "fabric", count, thickness: null, ...(hex ? { fabric: hex } : {}), fabricRef: { id: fabric.id, name: fabricName(fabric) } })}
        />
      )}
    </Section>
  );
}
