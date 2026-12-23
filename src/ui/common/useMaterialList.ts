"use client";

import { useState } from "react";
import type { Family } from "@/core/catalog/colourInfo";
import { filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import type { KeyName } from "@/core/storageKey";
import { useChoice } from "../hooks/useChoice";
import { useHeld } from "../stash/useHeld";

/** A list's brands or a brand's series, each with its count. */
export type Counts = [string, number][];

export interface MaterialListOptions<I extends Item<unknown>> {
  /** Everything the page can list: the catalogue and one's own. */
  items: readonly I[];
  /** The page's own filters (only mine, in my designs, the stash's): the counts beside the brands follow these alone. */
  keep: (i: I, held: ReadonlySet<string>) => boolean;
  /** What `keep` is given as `held` (`useHeld`): in this view, the filter that is on and what's in it now; null: nothing. */
  hold: (view: InventoryView) => { on: string; now: ReadonlySet<string> } | null;
  /** The brands to choose from, in their order, with how many of what's kept each has. */
  brandsOf: (kept: readonly I[]) => Counts;
  /** A brand's series, with how many of what's kept each has. */
  seriesOf: (kept: readonly I[], brand: string) => Counts;
  /** The views and the sorts, the first of each until another is chosen; the choice is kept in this browser under the key. */
  views: readonly InventoryView[];
  viewKey: KeyName;
  sorts: readonly InventorySort[];
  sortKey: KeyName;
  /** How what's found is ordered; else by the sort, as colours are. */
  order?: (found: I[], sort: InventorySort) => I[];
}

/**
 * A materials page's list, whatever it lists: what is chosen (brand, series, colour family, search, sort, view) and
 * what that leaves. The page's own filters come in as `keep`; its data and its stash stay with the page.
 */
export function useMaterialList<I extends Item<unknown>>({ items, keep, hold, brandsOf, seriesOf, views, viewKey, sorts, sortKey, order = sortItems }: MaterialListOptions<I>) {
  const [brand, setBrand] = useState<string | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useChoice<InventoryView>(viewKey, views, views[0]!);
  const [sort, setSort] = useChoice<InventorySort>(sortKey, sorts, sorts[0]!);
  const holding = hold(view);
  const held = useHeld(holding?.on ?? null, holding?.now ?? null);
  const keeps = (i: I) => keep(i, held);
  const kept = items.filter(keeps);
  const brands = brandsOf(kept);
  const seriesOfBrand = (b: string) => seriesOf(kept, b);
  const branches = brand ? seriesOfBrand(brand) : [];
  // a series the brand no longer shows filters nothing
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const filtered = filterItems(kept, { brand, onlyMine: false, family, series: inSeries, query });
  const shown = order(filtered, sort);
  const pickBrand = (b: string | null) => {
    if (b !== brand) setQuery("");
    setBrand(b);
    setSeries(null);
  };
  /** The search, the family and the series; the brand stays. */
  const clear = () => {
    setQuery("");
    setFamily(null);
    setSeries(null);
  };

  return { brand, setBrand, pickBrand, series, setSeries, inSeries, family, setFamily, query, setQuery, view, setView, sort, setSort, keep: keeps, kept, filtered, brands, seriesOfBrand, branches, shown, clear };
}
