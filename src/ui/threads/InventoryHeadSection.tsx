"use client";

import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import { MoreMenu, type MenuItem } from "../kit";
import { StashFileSection } from "../stash/StashFileSection";
import { InventoryHeadView } from "./InventoryHeadView";
import { FiltersButton } from "../common/FiltersButton";
import type { InventoryList } from "./useInventoryList";
import type { InventoryEdits } from "./useOwnColourEdits";

/** Built-in brands: your threads and beads can be added to them, but they can't be renamed or deleted. */
const BUILT_IN = new Set([...BUILT_IN_THREAD_BRANDS, ...Object.keys(BEAD_CATALOGUES)]);

/** The head of the Floss or Beads list; `filters`: the left panel's, for a window too narrow for it. */
export function InventoryHeadSection({ kind, list, edits, filters }: { kind: "thread" | "bead"; list: InventoryList; edits: InventoryEdits; filters: React.ReactNode }) {
  const { brand, inSeries, shown, stitching, shownView, setView, builtIn, query, setQuery, family, setFamily, branches, setSeries, sort, setSort } = list;
  const t = useTranslations("threadsPage");
  // one's own brand chosen: its rename and delete are in the page's ⋯
  const own: MenuItem[] = brand && !BUILT_IN.has(brand) ? [
    { label: t("renameBrand", { brand }), icon: "edit", testId: "brand-more-rename", onClick: () => edits.setBrandAction({ kind: "rename", brand }) },
    { label: t("deleteBrand", { brand }), icon: "trash", danger: true, testId: "brand-more-delete", onClick: () => void edits.deleteBrand(brand) },
  ] : [];
  return <InventoryHeadView kind={kind} brand={brand} inSeries={inSeries} count={shown.length} shown={shown} stitching={stitching} shownView={shownView} setView={setView}
    menu={stitching ? <StashFileSection kind={kind} extra={own} /> : !!own.length && <MoreMenu label={t("moreForBrand", { brand: brand! })} of={brand!} testId="brand-more" items={own} />}
    filtersButton={<FiltersButton label={t("quickFilters")} chosen={brand}>{filters}</FiltersButton>}
    onAdd={() => edits.setEditing({ kind, brand: brand ?? builtIn[0], ...(inSeries ? { series: inSeries } : {}) })}
    query={query} setQuery={setQuery} family={family} setFamily={setFamily} branches={branches} setSeries={setSeries} sort={sort} setSort={setSort} />;
}
