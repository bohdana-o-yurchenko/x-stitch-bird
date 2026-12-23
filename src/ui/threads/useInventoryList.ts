"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { seriesOf } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, countBy, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import { makeColor } from "@/core/color/colorEntry";
import type { StashFilter } from "@/core/stash/filters";
import type { PatternSummary } from "@/editor/types";
import { useMode } from "../account/mode";
import { useRoleKnown } from "../account/useRole";
import { useMaterialList, type Counts } from "../common/useMaterialList";
import { useColourStock } from "./useColourStock";
import { useLoadOwnColours, useOwnColours } from "./useOwnColours";

/** The brands counted: the built-in ones in their order (none left: 0), one's own after them by name. */
const brandsOf = (builtIn: readonly string[], kept: readonly Item[]): Counts => {
  const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
  for (const i of kept) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => (builtIn.includes(a) ? builtIn.indexOf(a) : 99) - (builtIn.includes(b) ? builtIn.indexOf(b) : 99) || a.localeCompare(b));
};
/** A bead brand's series (Mill Hill's series, Preciosa's glass): its branches in the brand list. */
const seriesIn = (kept: readonly Item[], b: string): Counts => {
  const list = countBy(kept, (i) => (i.entry.brand === b ? seriesOf(i.entry) : null));
  return list.length > 1 ? list : [];
};

/**
 * What Floss and Beads list (mobile plan 2.3): the whole catalogue with one's own colours among it, what is filtered
 * (brand, series, family, search, the stash's filters), sorted, the stash by colour, what to buy. Without the colour
 * picked (`useColourPanel`) and the editing of one's own colours (`useOwnColourEdits`).
 */
export function useInventoryList(kind: "thread" | "bead") {
  const tc = useTranslations("common");
  const own = useOwnColours(kind);
  const { lib, mine } = own;
  const stock = useColourStock(kind, mine);
  const { stash, stashSets } = stock;
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const builtIn = Object.keys(catalogues);
  /** The quick filters, over every brand: your own; used in your patterns. */
  const [onlyMine, setOnlyMine] = useState(false);
  const [inPatterns, setInPatterns] = useState(false);
  /** One of my stash's filters (SPEC §15.78): in it, to buy, on its way, set aside, free, used up. */
  const [stashFilter, setStashFilter] = useState<StashFilter | null>(null);
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekColourUses() ?? null);
  // design: which patterns use what; stitching: the stash (SPEC §15.79)
  const mode = useMode();
  // (the role not known yet: taken as stitching, so the head has its controls from the first paint)
  const known = useRoleKnown("stitch");
  const stitching = mode === "stitch" && known !== "none";
  const byPatterns = inPatterns && !stitching, byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;

  // the catalogue, your own after it
  const items = useMemo<Item[]>(() => [
    ...Object.values(catalogues).flat().map((entry) => ({ entry, own: null })),
    ...mine.map((c, i) => ({ entry: makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 1e6 + i, ...(c.series ? { series: c.series } : {}) }), own: c })),
  ], [catalogues, mine]);
  const { clear, ...list } = useMaterialList<Item>({
    items, views: VIEWS, viewKey: `${kind}sView`, sorts: SORTS, sortKey: `${kind}sSort`, brandsOf: (kept) => brandsOf(builtIn, kept), seriesOf: seriesIn,
    keep: (i, held) => (!ownOnly || !!i.own) && (!byPatterns || !!uses?.has(i.entry.id)) && (!byStash || stashSets[byStash].has(i.entry.id) || held.has(i.entry.id)),
    hold: (v) => (v === "shopping" && byStash ? { on: byStash, now: stashSets[byStash] } : null),
  });
  useLoadOwnColours(own);
  /** Shopping is stitching's: designing, that view is the compact list. */
  const shownView: InventoryView = list.view === "shopping" && !stitching ? "compact" : list.view;
  /** The Stash view (BACKLOG B61): stitching, − / + and the amount typed into. */
  const manager = stitching && shownView === "compact" && !!stash.items;
  /** The Ordering view: what's to order and what's on its way. */
  const shopping = stitching && shownView === "shopping";
  /** Its rows need the stash, the projects and the list. */
  const orderReady = !!stash.items && !!stock.plan && !!stock.wants.items;
  /** The Stash view waits for the stash in its place. */
  const stashComing = stitching && shownView === "compact" && !stash.items && !stash.failed;
  const usedCount = uses ? items.filter((i) => uses.has(i.entry.id)).length : null;
  const clearFilters = () => {
    clear();
    setOnlyMine(false);
    setInPatterns(false);
    setStashFilter(null);
  };

  return { tc, ...own, ...stock, ...list, catalogues, builtIn, onlyMine, setOnlyMine, inPatterns, setInPatterns, stashFilter, setStashFilter, uses, setUses, mode, stitching, byPatterns, byStash, ownOnly, shownView, manager, shopping, orderReady, stashComing, items, usedCount, clearFilters };
}

export type InventoryList = ReturnType<typeof useInventoryList>;
