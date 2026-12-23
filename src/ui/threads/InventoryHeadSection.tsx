"use client";

import { StashFileSection } from "../stash/StashFileSection";
import { InventoryHeadView } from "./InventoryHeadView";
import type { InventoryList } from "./useInventoryList";
import type { InventoryEdits } from "./useOwnColourEdits";

/** The head of the Floss or Beads list. */
export function InventoryHeadSection({ kind, list, edits }: { kind: "thread" | "bead"; list: InventoryList; edits: InventoryEdits }) {
  const { brand, inSeries, shown, stitching, shownView, setView, builtIn, query, setQuery, family, setFamily, branches, setSeries, sort, setSort } = list;
  return <InventoryHeadView kind={kind} brand={brand} inSeries={inSeries} count={shown.length} shown={shown} stitching={stitching} shownView={shownView} setView={setView}
    stashFile={stitching && <StashFileSection kind={kind} />}
    onAdd={() => edits.setEditing({ kind, brand: brand ?? builtIn[0], ...(inSeries ? { series: inSeries } : {}) })}
    query={query} setQuery={setQuery} family={family} setFamily={setFamily} branches={branches} setSeries={setSeries} sort={sort} setSort={setSort} />;
}
