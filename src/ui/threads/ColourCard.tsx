"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { PatternSummary } from "@/editor/types";
import { BEAD_CATALOGUES, THREAD_CATALOGUES, familyOf, flossFor, inOtherBrands, seriesOf, shades, similar as similarIn, type Match } from "@/core/catalog/colourInfo";
import { copyText } from "@/platform/files";
import { cx } from "../common/widgets";
import type { Item } from "@/core/catalog/inventoryView";
import { CopyCode, MaterialPanel, MoreFold } from "../common/MaterialPanel";
import { UsesList } from "../common/UsesList";
import { Button } from "../kit";
import { panelStyles } from "../common/materialsStyles";
import { ColourFactsView, ColourMoreView } from "./ColourPanelView";

/**
 * One colour (SPEC §15.57): on a wide screen a column of its own beside the list, always there; narrower, a sheet
 * from the bottom (`sheet`) that can be closed. Its swatch and numbers, the same colour in the other brands, its
 * shades lighter and darker, similar ones of its brand, and the patterns that use it. Every colour named here can be
 * picked — the panel moves to it (a short fade, nothing else moves).
 */
export function ColourCard({ item, sheet, pool, uses, preview, onPick, onClose, onDuplicate, onEdit, onDelete, extra, projects }: {
  item: Item;
  sheet: boolean;
  /** The colours of its brand (the catalogue's and your own), for similar ones and shades. */
  pool: readonly ColorEntry[];
  /** Patterns by colour id; null while they're read. */
  uses: Map<string, PatternSummary[]> | null;
  /** A pattern's picture (a link or data: URL), or null. */
  preview: (p: PatternSummary) => Promise<string | null>;
  onPick: (e: ColorEntry) => void;
  onClose: () => void;
  onDuplicate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** What other features add under the actions (the stash). */
  extra?: React.ReactNode;
  /** The projects it's in (SPEC §15.78), stitching (§15.79): shown instead of the patterns.  */
  projects?: React.ReactNode;
}) {
  const t = useTranslations("threadsPage");
  const e = item.entry, bead = e.kind === "bead";
  /** The colour just copied (its hex): said on the button till another colour shows. */
  const [copied, setCopied] = useState<string | null>(null);

  const others: Match[] = bead ? [flossFor(e), ...inOtherBrands(e, BEAD_CATALOGUES)].filter((m): m is Match => !!m) : inOtherBrands(e, THREAD_CATALOGUES);
  const similar = similarIn(e, pool);
  const ladder = shades(e, pool);
  const patterns = uses?.get(e.id) ?? [];
  const series = bead ? seriesOf(e) : null;
  const facts = [t(`family_${familyOf(e)}`), series, e.pack ? t("perPack", { n: e.pack }) : null, `RGB ${e.rgb.join(", ")}`].filter(Boolean).join(" · ");

  return (
    <MaterialPanel sheet={sheet} label={`${e.brand} ${e.code}`} bodyKey={e.id} onClose={onClose} testId="colour-panel"
      swatch={<div className={cx(panelStyles.swatch, bead && panelStyles.round)} style={{ background: e.hex }} />}
      title={<>
        <CopyCode text={`${e.brand} ${e.code}`} />
        {item.own && <span className={panelStyles.yours}>{t("yours")}</span>}
      </>}
      facts={<ColourFactsView e={e} facts={facts} copied={copied === e.id} onCopyHex={() => void copyText(e.hex).then((ok) => setCopied(ok ? e.id : null))} />}
      actions={<>
        {onEdit && <Button size="sm" onClick={onEdit}>{t("change")}</Button>}
        <Button size="sm" onClick={onDuplicate}>{t("duplicate")}</Button>
        {onDelete && <Button variant="ghost" size="sm" className={panelStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
      </>}
      stash={extra}
      more={(others.length > 0 || ladder.length > 1 || similar.close.length > 0 || similar.alone) && (
        <MoreFold title={t("moreAbout")} testId="colour-more">
          <ColourMoreView e={e} others={others} ladder={ladder} similar={similar} onPick={onPick} />
        </MoreFold>
      )}
      uses={<UsesList testId="colour-patterns" title={projects ? t("inProjects") : t("inPatterns")} items={uses && patterns} empty={t("notInPatterns")} preview={preview} instead={projects} />} />
  );
}
