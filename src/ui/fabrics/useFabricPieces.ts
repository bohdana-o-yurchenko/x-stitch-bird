"use client";

import { useMemo } from "react";
import type { FabricStash } from "@/core/stash/stash";
import { fabricFilters } from "@/core/stash/filters";
import { fabricStocks, noFabricStock } from "@/core/stash/views";
import type { FabricWant } from "@/core/stash/wants";
import { stashOf, stashStore } from "@/editor/stash";
import { usePlan } from "../projects/useProjects";
import { useStashShort } from "../stash/StashSection";
import { useNotes } from "../stash/useNotes";
import { useStash } from "../stash/useStash";
import { useStockDot } from "../stash/useStockWords";
import { useWants } from "../stash/useWants";

/**
 * The stash's side of Fabrics: the pieces of each fabric, what the projects need of it and which piece is set aside,
 * what is on the shopping list and on its way, its note and its status.
 */
export function useFabricPieces() {
  const plan = usePlan();
  const stash = useStash();
  const stashShort = useStashShort();
  const notes = useNotes();
  /** The stash's pieces by fabric: looked up for every row of the list. */
  const piecesByRef = useMemo(() => {
    const by = new Map<string, FabricStash[]>();
    for (const i of stash.items?.values() ?? []) if (i.what === "fabric" && !i.ordered) by.set(i.ref, [...(by.get(i.ref) ?? []), i]);
    return by;
  }, [stash.items]);
  /** Each fabric's pieces against what the queue's projects need. */
  const stocks = useMemo(() => fabricStocks(plan, stash.items?.values() ?? []), [plan, stash.items]);
  /** Who a set-aside piece is for. */
  const projectNames = useMemo(() => new Map((plan?.projects ?? []).map((p) => [p.project.id, p.project.name])), [plan]);
  const wants = useWants();
  const stashSets = useMemo(() => fabricFilters(stash.items, plan, wants.items?.values()), [stash.items, plan, wants.items]);
  /** By fabric: the projects that lack a piece of it, pieces on the list, pieces on their way. */
  const shopBy = useMemo(() => {
    const by = new Map<string, { lacking: { project: string; name: string; w: number; h: number }[]; wanted: FabricWant[]; coming: FabricStash[] }>();
    const of = (ref: string) => by.get(ref) ?? (by.set(ref, { lacking: [], wanted: [], coming: [] }), by.get(ref)!);
    for (const x of plan?.toBuy.fabrics ?? []) if (x.need.ref) of(x.need.ref).lacking.push({ project: x.project, name: plan!.projects.find((p) => p.project.id === x.project)?.project.name ?? "", w: x.need.w, h: x.need.h });
    for (const w of wants.items?.values() ?? []) if (w.what === "fabric") of(w.ref).wanted.push(w);
    for (const i of stash.items?.values() ?? []) if (i.what === "fabric" && i.ordered) of(i.ref).coming.push(i);
    return by;
  }, [plan, wants.items, stash.items]);
  /** How much of a fabric is in the stash, in words (none: not there). */
  const stashWords = (id: string) => stashShort(stashOf(stash.items, id));
  const stockDot = useStockDot();
  /** A tile's status against the projects. */
  const dot = (id: string) => stockDot(stocks.get(id) ?? noFabricStock(), stashWords(id));
  /** A fabric's note (core/notes): the fabric as a whole, in the stash or not. */
  const noteFor = (id: string) => notes.byRef.get(id) ?? "";

  return { plan, stash, stashShort, stashWords, noteFor, dot, piecesByRef, stocks, projectNames, wants, stashSets, shopBy, reloadStash: stashStore.reload };
}
