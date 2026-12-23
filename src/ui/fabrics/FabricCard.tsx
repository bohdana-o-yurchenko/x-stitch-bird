"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { articleName, colourNameIn, fabricEntry, lookAlikes, lookHex, type Fabric, fabricTitle } from "@/core/fabrics/fabrics";
import type { PatternSummary } from "@/editor/types";
import { cx, ui } from "../common/widgets";
import { CopyCode, MaterialPanel, MoreFold } from "../common/MaterialPanel";
import { UsesList } from "../common/UsesList";
import { Button, Tag, unknownSwatchClass } from "../kit";
import { panelStyles } from "../common/materialsStyles";
import { FabricFactsView, FabricMoreView } from "./FabricPanelView";

/**
 * One fabric (SPEC §15.69), beside the list or as a sheet: its swatch (drawn through DMC), maker, fabric, count,
 * article number (for ordering); the DMC it looks like; this colour in other fabrics — the exact ones (the same DMC) and
 * similar ones, each can be picked. `extra`: what other features add (the stash's amounts).
 */
export function FabricCard({ fabric, sheet, all, uses, preview, projects, onPick, onClose, onDuplicate, onEdit, onDelete, extra }: {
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

  return (
    <MaterialPanel sheet={sheet} label={`${articleName(f)} ${f.code}`} bodyKey={f.id} onClose={onClose} testId="fabric-panel"
      swatch={<div className={cx(panelStyles.swatch, !hex && unknownSwatchClass)} style={{ backgroundColor: fabricEntry(f).hex }} />}
      title={<>
        <CopyCode text={fabricTitle(f)} />
        {f.own && <span className={panelStyles.yours}>{t("yours")}</span>}
        {f.discontinued && <Tag testId="fabric-discontinued">{t("discontinued")}</Tag>}
      </>}
      facts={<FabricFactsView f={f} name={name} facts={facts} />}
      actions={<>
        {onEdit && <Button size="sm" onClick={onEdit}>{t("change")}</Button>}
        <Button size="sm" onClick={onDuplicate}>{t("duplicate")}</Button>
        {onDelete && <Button variant="ghost" size="sm" className={panelStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
      </>}
      stash={extra}
      more={<>
        {f.look && (
          <MoreFold title={t("moreAbout")} testId="fabric-more">
            <FabricMoreView f={f} alikes={alikes} onPick={onPick} />
          </MoreFold>
        )}
        {!f.look && <p className={ui.hint}>{t("lookUnknown")}</p>}
      </>}
      uses={<UsesList testId="fabric-patterns" title={projects ? tt("inProjects") : tt("inPatterns")} items={uses && patterns} empty={tt("notInPatterns")} preview={preview} instead={projects} />} />
  );
}
