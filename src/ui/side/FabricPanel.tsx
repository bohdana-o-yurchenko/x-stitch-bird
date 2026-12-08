"use client";

import { BASES, calcSettings, fabricSizes, LIMITS } from "@/core/calculator/fabric";
import { Section } from "./Section";
import { useTranslations } from "next-intl";

import { useCommand, useEditorState } from "../hooks/editor";
import { BaseSwitch, CountSelect } from "../threads/FabricPick";
import { NumberSetting } from "./NumberSetting";
import { useState } from "react";
import { fabricName } from "@/core/fabrics/fabrics";
import { perInch } from "@/core/pattern/createPattern";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import s from "./side.module.css";
import { Button, NumberField, Select, Switch } from "../kit";

/**
 * Fabric & size (SPEC §7.3, §15.32, §15.67): what it's stitched on — the base, its count, thickness and colour — then
 * the design's size and, on fabric, the margins and what to cut (on a blank: the holes it needs); the grid; numbering.
 */
export function FabricPanel() {
  const t = useTranslations("fabric");
  const tf = useTranslations("fabricsPage");
  const run = useCommand();
  const [picking, setPicking] = useState(false);
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const set = calcSettings(p), size = fabricSizes(p), base = BASES[set.base];
  const cm = (n: number) => n.toFixed(1), inch = (n: number) => (n / 2.54).toFixed(1);
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  const grid = p.grid;
  return (
    <Section id="fabric" title={t("heading")}>
      <div className={s.group}>
        <h4 className={s.groupTitle}>{t("fabricGroup")}</h4>
        <div className={s.prow}>
          <span className={s.prowLabel}>{t("base")}</span>
          <BaseSwitch value={set.base} onChange={(next) => run("pattern.setFabric", { base: next })} />
        </div>
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("count")}</span>
          <CountSelect base={set.base} value={p.count} onChange={(count) => run("pattern.setFabric", { count })} />
        </label>
        <NumberSetting label={t("thickness")} unit={t("mm")} value={set.thickness} step={0.1} limits={LIMITS.thickness} testId="thickness"
          onChange={(thickness) => run("pattern.setFabric", { thickness })} />
        <label className={s.prow}>
          <span className={s.prowLabel}>{t("colour")}</span>
          <input type="color" className={s.colourSwatch} value={p.fabric} onChange={(e) => run("pattern.setFabric", { fabric: e.target.value })} />
        </label>
        {set.base === "fabric" && (
          <>
            <div className={s.prow}>
              <span className={s.prowLabel}>{tf("realFabric")}</span>
              <Button size="sm" onClick={() => setPicking(true)} testId="real-fabric-pick">{tf("pick")}</Button>
              {p.fabricRef && <Button variant="ghost" size="sm" onClick={() => run("pattern.setFabric", { fabricRef: null })}>{tf("clear")}</Button>}
            </div>
            {p.fabricRef && <div className={s.prowNote} data-testid="real-fabric">{p.fabricRef.name}</div>}
          </>
        )}
      </div>
      {picking && (
        <FabricPickDialog
          count={perInch(p.count)}
          current={p.fabricRef?.id}
          onClose={() => setPicking(false)}
          onPick={({ fabric, count, hex }) => run("pattern.setFabric", { base: "fabric", count, ...(hex ? { fabric: hex } : {}), fabricRef: { id: fabric.id, name: fabricName(fabric) } })}
        />
      )}
      <div className={s.group} data-testid="fabric-sizes">
        <h4 className={s.groupTitle}>{t("sizeGroup")}</h4>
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
      <div className={s.group}>
        <h4 className={s.groupTitle}>{t("gridSize")}</h4>
        <div className={s.prow}>{t.rich("grid", { w: p.w, h: p.h, b })}</div>
        {/* everything that changes the size lives here (SPEC §15.32) */}
        <div className={s.buttons} role="group" aria-label={t("gridSize")}>
          <Button size="sm" onClick={() => run("pattern.requestResize")}>{t("resize")}</Button>
          <Button size="sm" onClick={() => run("transform.requestExtend")}>{t("extend")}</Button>
          <Button size="sm" onClick={() => run("transform.crop")}>{t("crop")}</Button>
        </div>
      </div>
      <div className={s.group}>
        <h4 className={s.groupTitle}>{t("numbering")}</h4>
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
