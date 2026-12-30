"use client";

import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import type { PatternSummary } from "@/editor/types";
import { MaterialPanel } from "../common/MaterialPanel";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { UsesList } from "../common/UsesList";
import { Button, Icon } from "../kit";
import { useStitchCard } from "./useStitchCard";
import s from "./stitches.module.css";

/**
 * One special stitch, as the colour panel shows a colour: on a wide screen a column beside the list, narrower a sheet
 * from the bottom. Its chart large and numbered, **Play**, its facts, what can be done with it, its steps, and the
 * patterns that use it (each opens in the editor).
 */
export function StitchCard({ def, name, sheet, uses, usesFailed, onRetryUses, preview, onClose, onEdit, onCopy, onDelete }: {
  def: SpecialDef;
  name: string;
  sheet: boolean;
  /** Patterns by stitch id; null while they're read. */
  uses: Map<string, PatternSummary[]> | null;
  usesFailed: boolean;
  onRetryUses: () => void;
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
      picture={<SpecialDiagram w={def.w} h={def.h} lines={st.lines} size="lg" />}
      facts={`${t("info", { w: def.w, h: def.h, n: def.lines.length })}, ${t("over2")}`}
      tags={st.builtIn ? [] : [{ text: t("yours") }]}
      menu={st.builtIn ? [] : [
        { id: "edit", label: t("change"), icon: "edit", onClick: onEdit },
        { id: "copy", label: t("copy"), icon: "duplicate", onClick: onCopy },
        { id: "delete", label: t("delete"), icon: "trash", danger: true, onClick: onDelete },
      ]}
      act={st.builtIn && <Button wide icon="duplicate" onClick={onCopy}>{t("makeOwn")}</Button>}
      stash={
        <section data-testid="stitch-steps">
          <h3 className={s.stepsTitle}><Icon name="stitch" />{t("order")}</h3>
          <p className={s.legend}>{t("legend")}</p>
          <ol className={s.steps}>
            {def.lines.map((_, i) => <li key={i}>{ts("stitchN", { up: 2 * i + 1, down: 2 * i + 2 })}</li>)}
          </ol>
          <Button wide testId="stitch-play" onClick={st.play}>{ts("play")}</Button>
        </section>
      }
      uses={<UsesList testId="stitch-patterns" title={t("inPatterns")} items={st.patterns} empty={t("notInPatterns")} failed={usesFailed} onRetry={onRetryUses} preview={preview} />} />
  );
}
