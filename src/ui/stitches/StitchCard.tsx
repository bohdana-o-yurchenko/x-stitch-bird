"use client";

import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import type { PatternSummary } from "@/editor/types";
import { MaterialPanel } from "../common/MaterialPanel";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { UsesList } from "../common/UsesList";
import { ui } from "../common/widgets";
import { panelStyles } from "../common/materialsStyles";
import { Button } from "../kit";
import { useStitchCard } from "./useStitchCard";
import s from "./stitches.module.css";

/**
 * One special stitch, as the colour panel shows a colour: on a wide screen a column beside the list, narrower a sheet
 * from the bottom. Its chart large and numbered, **Play**, its facts, what can be done with it, its steps, and the
 * patterns that use it (each opens in the editor).
 */
export function StitchCard({ def, name, sheet, uses, preview, onClose, onEdit, onCopy, onDelete }: {
  def: SpecialDef;
  name: string;
  sheet: boolean;
  /** Patterns by stitch id; null while they're read. */
  uses: Map<string, PatternSummary[]> | null;
  preview: (p: PatternSummary) => Promise<string | null>;
  onClose: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("stitchesPage");
  const ts = useTranslations("specials");
  const st = useStitchCard(def, uses);
  return (
    <MaterialPanel sheet={sheet} label={name} bodyKey={def.id} onClose={onClose} testId="stitch-view"
      swatch={
        <div className={s.chart}>
          <SpecialDiagram w={def.w} h={def.h} lines={st.lines} room={300} maxCell={120} />
          <Button size="sm" className={s.play} testId="stitch-play" onClick={st.play}>▶ {ts("play")}</Button>
        </div>
      }
      title={<>
        {name}
        {!st.builtIn && <span className={panelStyles.yours}>{t("yours")}</span>}
      </>}
      facts={<p className={panelStyles.facts}><span>{t("info", { w: def.w, h: def.h, n: def.lines.length })} · {t("over2")}</span></p>}
      actions={st.builtIn ? (
        <Button size="sm" onClick={onCopy}>{t("makeOwn")}</Button>
      ) : (
        <>
          <Button size="sm" onClick={onEdit}>{t("change")}</Button>
          <Button size="sm" onClick={onCopy}>{t("copy")}</Button>
          <Button variant="ghost" size="sm" className={panelStyles.delete} onClick={onDelete}>{t("delete")}</Button>
        </>
      )}
      more={
        <section className={panelStyles.section} data-testid="stitch-steps">
          <h3>{t("order")}</h3>
          <p className={ui.hint}>{t("legend")}</p>
          <ol className={s.steps}>
            {def.lines.map((_, i) => <li key={i}>{ts("stitchN", { up: 2 * i + 1, down: 2 * i + 2 })}</li>)}
          </ol>
        </section>
      }
      uses={<UsesList testId="stitch-patterns" title={t("inPatterns")} items={st.patterns} empty={t("notInPatterns")} preview={preview} />} />
  );
}
