"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { shownName } from "@/core/labels/colourLabel";
import type { PatternSummary } from "@/editor/types";
import { BEAD_CATALOGUES, THREAD_CATALOGUES, familyOf, flossFor, inOtherBrands, seriesOf, shades, similar as similarIn, type Match } from "@/core/catalog/colourInfo";
import type { Item } from "@/core/catalog/inventoryView";
import { MaterialPanel, MaterialMore } from "../common/MaterialPanel";
import { UsesList } from "../common/UsesList";
import { ColourFactsView, ColourMoreView } from "./ColourPanelView";

/**
 * One colour (SPEC §15.57): on a wide screen a column of its own beside the list, always there; narrower, a sheet
 * from the bottom (`sheet`) that can be closed. Its swatch and numbers, the same colour in the other brands, its
 * shades lighter and darker, similar ones of its brand, and the patterns that use it. Every colour named here can be
 * picked — the panel moves to it (a short fade, nothing else moves).
 */
export function ColourCard({ item, sheet, pool, uses, usesFailed, onRetryUses, preview, onPick, onClose, onDuplicate, onEdit, onDelete, extra, projects }: {
  item: Item;
  sheet: boolean;
  /** The colours of its brand (the catalogue's and your own), for similar ones and shades. */
  pool: readonly ColorEntry[];
  /** Patterns by colour id; null while they're read. */
  uses: Map<string, PatternSummary[]> | null;
  usesFailed: boolean;
  onRetryUses: () => void;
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
  const locale = useLocale();
  const e = item.entry, bead = e.kind === "bead";

  const others: Match[] = bead ? [flossFor(e), ...inOtherBrands(e, BEAD_CATALOGUES)].filter((m): m is Match => !!m) : inOtherBrands(e, THREAD_CATALOGUES);
  const similar = similarIn(e, pool);
  const ladder = shades(e, pool);
  const patterns = uses?.get(e.id) ?? [];
  const series = bead ? seriesOf(e) : null;
  // the families' names are also chips and filters' words: said here inside a line, in small letters
  const facts = [t(`family_${familyOf(e)}`).toLocaleLowerCase(locale), series, e.pack ? t("perPack", { n: e.pack }) : null, bead ? null : `RGB ${e.rgb.join(", ")}`].filter(Boolean).join(", ");

  return (
    <MaterialPanel sheet={sheet} label={`${e.brand} ${e.code}`} bodyKey={e.id} onClose={onClose} testId="colour-panel"
      hex={e.hex} code={`${e.brand} ${e.code}`} name={shownName(e) ? e.name : null} facts={<ColourFactsView e={e} facts={facts} />}
      tags={item.own ? [{ text: t("yours") }] : []}
      menu={[
        ...(onEdit ? [{ id: "edit", label: t("change"), testId: "colour-menu-edit", icon: "edit" as const, onClick: onEdit }] : []),
        { id: "copy", label: t("duplicate"), testId: "colour-menu-copy", icon: "duplicate", onClick: onDuplicate },
        ...(onDelete ? [{ id: "delete", label: t("delete"), testId: "colour-menu-remove", icon: "trash" as const, danger: true, onClick: onDelete }] : []),
      ]}
      stash={extra}
      more={(others.length > 0 || ladder.length > 1 || similar.close.length > 0 || similar.alone) && (
        <MaterialMore title={t("moreAbout")} testId="colour-more">
          <ColourMoreView e={e} others={others} ladder={ladder} similar={similar} onPick={onPick} />
        </MaterialMore>
      )}
      uses={<UsesList testId="colour-patterns" title={projects ? t("inProjects") : t("inPatterns")} items={uses && patterns} empty={t("notInPatterns")} failed={usesFailed} onRetry={onRetryUses} preview={preview} instead={projects} />} />
  );
}
