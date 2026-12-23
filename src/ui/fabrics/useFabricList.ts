"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { seriesOf } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, countBy, sortItems, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import { FABRIC_MAKERS, FABRICS, fabricEntry, type Fabric } from "@/core/fabrics/fabrics";
import type { FabricFilter } from "@/core/stash/filters";
import { useMode } from "../account/mode";
import { useRoleKnown } from "../account/useRole";
import { useMaterialList } from "../common/useMaterialList";
import { useFabricPieces } from "./useFabricPieces";
import { useLoadOwnFabrics, useOwnFabrics } from "./useOwnFabrics";

export type FabricItem = Item<Fabric> & { fabric: Fabric };

export const asItem = (fabric: Fabric, order: number, locale?: string): FabricItem => ({ entry: fabricEntry(fabric, order, locale), own: fabric.own ? fabric : null, fabric });

/**
 * The fabrics list (mobile plan 2.3): every maker's fabric with one's own among it, filtered (maker, article, family,
 * search, the stash's filters), sorted, the stash's pieces by fabric, what to buy. Without the fabric picked
 * (`useFabricPanel`) and the editing of one's own (`useOwnFabricEdits`).
 */
export function useFabricList() {
  const tc = useTranslations("common");
  const locale = useLocale();
  const mine = useOwnFabrics();
  const { own, usedIds } = mine;
  const [onlyMine, setOnlyMine] = useState(false);
  const [inPatterns, setInPatterns] = useState(false);
  /** One of my stash's filters (SPEC §15.78): in it, to buy, set aside, free. */
  const [stashFilter, setStashFilter] = useState<FabricFilter | null>(null);
  const stock = useFabricPieces();
  const { stash, stashSets } = stock;
  const all = useMemo(() => [...FABRICS, ...(own ?? [])], [own]);
  const items = useMemo(() => all.map((f, i) => asItem(f, i, locale)), [all, locale]);
  // the stash only while stitching (SPEC §15.79)
  // (the role not known yet: taken as stitching, so the head has its controls from the first paint)
  const known = useRoleKnown("stitch");
  const stitching = useMode() === "stitch" && known !== "none";
  const byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;
  const byPatterns = inPatterns && !stitching;
  const { brand: maker, setBrand: setMaker, series: article, setSeries: setArticle, inSeries: inArticle, seriesOfBrand: articlesOf, brands: makers, clear, view, ...list } = useMaterialList<FabricItem>({
    items, views: VIEWS, viewKey: "fabricsView", sorts: SORTS, sortKey: "fabricsSort",
    // "by number": article by article, each in its colours' order (the catalogue's); the other sorts as on Floss
    order: (found, sort) => (sort === "code" ? [...found].sort((a, b) => a.entry.order - b.entry.order) : sortItems(found, sort)),
    brandsOf: (kept) => [...new Map([...FABRIC_MAKERS.map((m): [string, number] => [m, 0]), ...countBy(kept, (i) => i.fabric.maker)])],
    seriesOf: (kept, m) => countBy(kept, (i) => (i.fabric.maker === m ? seriesOf(i.entry) : null)),
    keep: (i, held) => (!ownOnly || !!i.own) && (!byPatterns || !!usedIds?.has(i.fabric.id)) && (!byStash || stashSets[byStash].has(i.fabric.id) || held.has(i.fabric.id)),
    hold: (v) => (v === "shopping" && byStash ? { on: byStash, now: stashSets[byStash] } : null),
  });
  useLoadOwnFabrics(mine);
  /** Shopping is stitching's (BACKLOG B61): designing, that view is the compact list. */
  const shownView: InventoryView = view === "shopping" && !stitching ? "compact" : view;
  const shopping = stitching && shownView === "shopping";
  const orderReady = !!stash.items && !!stock.plan && !!stock.wants.items;
  /** The Stash view waits for the stash in its place. */
  const stashComing = stitching && shownView === "compact" && !stash.items && !stash.failed;
  const usedCount = usedIds ? items.filter((i) => usedIds.has(i.fabric.id)).length : null;
  const clearFilters = () => {
    clear();
    setOnlyMine(false);
    setInPatterns(false);
    setStashFilter(null);
  };
  return { tc, ...mine, maker, setMaker, article, setArticle, view, ...stock, ...list, onlyMine, setOnlyMine, inPatterns, setInPatterns, usedCount, stashFilter, setStashFilter, all, items, stitching, byStash, ownOnly, shownView, shopping, orderReady, stashComing, quickOn: ownOnly || byPatterns || !!byStash, makers, articlesOf, inArticle, clearFilters };
}

export type FabricList = ReturnType<typeof useFabricList>;
