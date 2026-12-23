"use client";

import { useMemo, useState } from "react";
import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { seriesOf } from "@/core/catalog/colourInfo";
import { countBy, filterItems, type Item } from "@/core/catalog/inventoryView";
import { brandCounts, catalogueWithOwn, makerSeries, nearestFirst, ofBrand, type PickKind } from "@/core/catalog/pick";
import type { ColorEntry } from "@/core/color/colorEntry";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import type { CustomColor } from "@/core/pattern/types";

/**
 * The catalogue of a kind with one's own, narrowed by brand, series and words. `near`: nearest to it first, itself left
 * out. `keep`: what of it is offered at all (only the stash's) — the counts follow. `tab`: always one brand, chosen by
 * the caller (the design's brands as tabs): its series are the maker's own, and words don't look for a hex.
 */
export function useColourCatalogue({ kind, own, near = null, keep, tab }: { kind: PickKind; own: readonly CustomColor[]; near?: ColorEntry | null; keep?: (i: Item) => boolean; tab?: string }) {
  const [chosen, setBrand] = useState<string | null>(null);
  const brand = tab ?? chosen;
  const [series, setSeries] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const builtIn = kind === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES);
  const all = useMemo(() => nearestFirst(catalogueWithOwn(kind, own).filter((i) => i.entry.id !== near?.id), near), [kind, own, near]);
  const kept = keep ? all.filter(keep) : all;
  /** A brand's series, when it has several. */
  const seriesOfBrand = (b: string) => {
    const list = countBy(kept, (i) => (i.entry.brand === b ? seriesOf(i.entry) : null));
    return list.length > 1 ? list : [];
  };
  const branches = tab !== undefined ? makerSeries(kept, tab) : brand ? seriesOfBrand(brand) : [];
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const pickBrand = (b: string | null) => {
    setBrand(b);
    setSeries(null);
  };
  // the same list until what it's made of changes: a windowed one measures again only then
  const items = useMemo(
    () => (tab !== undefined ? ofBrand(kept, { brand: tab, series: inSeries, query }) : filterItems(kept, { brand, onlyMine: false, family: null, series: inSeries, query })),
    [kept, tab, brand, inSeries, query],
  );
  return {
    /** Everything, in order; `items`: what the filters leave. */
    all,
    items,
    brands: brandCounts(kept, builtIn),
    brand, setBrand: pickBrand,
    branches, seriesOfBrand, series: inSeries, setSeries,
    query, setQuery,
    clear: () => {
      pickBrand(null);
      setQuery("");
    },
  };
}
