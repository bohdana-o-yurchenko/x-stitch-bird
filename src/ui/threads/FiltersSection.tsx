"use client";

import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import { STASH_FILTERS } from "@/core/stash/filters";
import { MaterialsNav } from "./MaterialsNavView";
import type { InventoryList } from "./useInventoryList";
import type { InventoryEdits } from "./useOwnColourEdits";

/** Built-in brands: your threads and beads can be added to them, but they can't be renamed or deleted. */
const BUILT_IN = new Set([...BUILT_IN_THREAD_BRANDS, ...Object.keys(BEAD_CATALOGUES)]);

/** The brands beside the list: the quick filters, or stitching the stash's; a brand's series under it. */
export function FiltersSection({ list, edits }: { list: InventoryList; edits: InventoryEdits }) {
  const t = useTranslations("threadsPage");
  const ts = useTranslations("stash");
  const { stitching, ownOnly, setOnlyMine, mine, inPatterns, setInPatterns, usedCount, stash, stashFilter, setStashFilter, stashSets, brands, brand, pickBrand, branches, seriesOfBrand, inSeries, setSeries, byPatterns, byStash } = list;
  const { setBrandAction, deleteBrand } = edits;
  return (
    <MaterialsNav
      quick={[
        ...(stitching ? [] : [
          { id: "only-mine", label: t("onlyMine"), on: ownOnly, set: setOnlyMine, count: mine.length },
          { id: "in-patterns", label: t("inMyPatterns"), on: inPatterns, set: setInPatterns, count: usedCount ?? (inPatterns ? "…" : "") },
        ]),
      ]}
      stash={!stitching ? undefined : {
        title: ts("filtersTitle"),
        items: STASH_FILTERS.filter((f) => f === "in" || stash.level !== "none").map((f) => ({
          id: f === "in" ? "in-stash" : `stash-${f}`, label: ts(`filter_${f}`), on: stashFilter === f, set: (on: boolean) => setStashFilter(on ? f : null),
          count: stash.items ? stashSets[f].size : "…",
        })),
      }}
      brands={brands}
      brand={brand}
      onBrand={pickBrand}
      seriesOf={(b) => (b === brand ? branches : seriesOfBrand(b))}
      series={inSeries}
      onSeries={setSeries}
      filtering={ownOnly || byPatterns || !!byStash}
      tools={(b) => (BUILT_IN.has(b) ? null : { rename: () => setBrandAction({ kind: "rename", brand: b }), remove: () => void deleteBrand(b) })}
    />
  );
}
