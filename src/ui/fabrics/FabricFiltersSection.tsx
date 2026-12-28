"use client";

import { useTranslations } from "next-intl";
import { FABRIC_FILTERS } from "@/core/stash/filters";
import { MaterialsNav } from "../threads/MaterialsNavView";
import type { FabricList } from "./useFabricList";

/** The makers beside the list: the quick filters, or stitching the stash's; a maker's articles under it. */
export function FabricFiltersSection({ list }: { list: FabricList }) {
  const tt = useTranslations("threadsPage");
  const ts = useTranslations("stash");
  const { stitching, ownOnly, setOnlyMine, own, inPatterns, setInPatterns, usedCount, stash, stashFilter, setStashFilter, stashSets, makers, maker, setMaker, setArticle, setQuery, articlesOf, inArticle, quickOn } = list;
  return (
    <MaterialsNav
      testId="fabric-makers"
      className=""
      quick={stitching ? [] : [
        { id: "only-mine", label: tt("onlyMine"), on: ownOnly, set: setOnlyMine, count: own?.length ?? "" },
        { id: "in-patterns", label: tt("inMyPatterns"), on: inPatterns, set: setInPatterns, count: usedCount ?? (inPatterns ? "…" : "") },
      ]}
      stash={!stitching ? undefined : {
        title: ts("filtersTitle"),
        items: FABRIC_FILTERS.filter((f) => f === "in" || stash.level !== "none").map((f) => ({
          id: f === "in" ? "in-stash" : `stash-${f}`, label: ts(`filter_${f}`), on: stashFilter === f, set: (on: boolean) => setStashFilter(on ? f : null),
          count: stash.items ? stashSets[f].size : "…",
        })),
      }}
      brands={makers}
      brand={maker}
      onBrand={(m) => {
        if (m !== maker) setQuery("");
        setMaker(m);
        setArticle(null);
      }}
      seriesOf={articlesOf}
      series={inArticle}
      onSeries={setArticle}
      filtering={quickOn}
    />
  );
}
