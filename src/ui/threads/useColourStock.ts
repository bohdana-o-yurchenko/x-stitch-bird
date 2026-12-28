"use client";

import { stashStore } from "@/editor/stash";
import { useCallback, useMemo } from "react";
import { libraryColor } from "@/core/catalog/catalog";
import type { CustomColor } from "@/core/pattern/types";
import { stashFilters } from "@/core/stash/filters";
import type { StashItem } from "@/core/stash/stash";
import { colourStocks, noStock } from "@/core/stash/views";
import { stashOf } from "@/editor/stash";
import { usePlan } from "../projects/useProjects";
import { useStashShort } from "../stash/StashSection";
import { useNotes } from "../stash/useNotes";
import { useStash } from "../stash/useStash";
import { useStockDot } from "../stash/useStockWords";
import { useWants } from "../stash/useWants";

/**
 * The stash's side of Floss and Beads: what there is of each colour, what the projects need of it, what is on the
 * shopping list, its note and its status. `mine`: one's own colours of this kind.
 */
export function useColourStock(kind: "thread" | "bead", mine: readonly CustomColor[]) {
  const plan = usePlan();
  const stash = useStash();
  const stashShort = useStashShort();
  const notes = useNotes();
  /** The stash by colour: looked up for every row of the list. */
  const stashByRef = useMemo(() => {
    const by = new Map<string, StashItem[]>();
    for (const i of stash.items?.values() ?? []) by.set(i.ref, [...(by.get(i.ref) ?? []), i]);
    return by;
  }, [stash.items]);
  /** The Stash view's rows of a colour: one for each size it has in the stash (Preciosa), else one. */
  const stashLines = useCallback((i: { entry: { id: string } }) => Math.max(1, stashByRef.get(i.entry.id)?.filter((x) => x.what === kind).length ?? 0), [stashByRef, kind]);
  const wants = useWants();
  const wantsList = useMemo(() => [...(wants.items?.values() ?? [])], [wants.items]);
  const stashSets = useMemo(() => stashFilters(kind, stash.items, plan, wantsList), [kind, stash.items, plan, wantsList]);
  /** What's to buy of each colour of this kind, for all open projects. */
  const buyByRef = useMemo(() => {
    const by = new Map<string, { short: number; skeins?: number; packs?: number; beads?: number; projects: string[] }>();
    const name = (id: string) => plan?.projects.find((p) => p.project.id === id)?.project.name ?? "";
    if (kind === "thread") for (const x of plan?.toBuy.threads ?? []) by.set(x.need.ref, { short: x.metres, skeins: x.skeins, projects: x.projects.map(name) });
    else for (const x of plan?.toBuy.beads ?? []) by.set(x.need.ref, { short: x.beads, packs: x.packs, beads: x.beads, projects: x.projects.map(name) });
    return by;
  }, [plan, kind]);
  /** Each colour's stash against what the queue's projects need. */
  const stocks = useMemo(() => {
    const own = new Map(mine.map((c) => [c.id, c]));
    return colourStocks(kind, plan, stash.items?.values() ?? [], (ref) => libraryColor(ref) ?? own.get(ref));
  }, [kind, plan, stash.items, mine]);
  /** A colour's note (core/notes): the colour as a whole, in the stash or not. */
  const noteFor = (id: string) => notes.byRef.get(id) ?? "";
  /** How much of a colour is in the stash, in words (none: not there). */
  const stashWords = (id: string) => stashShort(stashOf(stash.items, id));
  const stockDot = useStockDot();
  /** A tile's status against the projects. */
  const dot = (id: string) => stockDot(stocks.get(id) ?? noStock(), stashWords(id));

  return { plan, stash, stashShort, stashWords, noteFor, dot, stashByRef, stashLines, reloadStash: stashStore.reload, stocks, wants, wantsList, stashSets, buyByRef };
}
