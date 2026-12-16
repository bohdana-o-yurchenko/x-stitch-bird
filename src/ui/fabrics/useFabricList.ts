"use client";

import { useEffect, useMemo, useState } from "react";
import { useNotes } from "../stash/useNotes";
import { useLocale, useTranslations } from "next-intl";
import { seriesOf, type Family } from "@/core/catalog/colourInfo";
import { canonicalFabricId, FABRIC_MAKERS, FABRICS, fabricEntry, type Fabric } from "@/core/fabrics/fabrics";
import { ownFabrics } from "@/editor/fabrics";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useSignedInOnly } from "../account/useSignedInOnly";
import type { FabricStash } from "@/core/stash/stash";
import { useStockDot } from "../stash/useStockWords";
import { noFabricStock, fabricStocks } from "@/core/stash/views";
import { countBy } from "../threads/MaterialsNav";
import { useStashShort } from "../stash/StashSection";
import { useMode } from "../account/mode";
import { useRoleKnown } from "../account/useRole";
import { useStash } from "../stash/useStash";
import { fabricFilters, useHeld, type FabricFilter } from "../stash/stashFilters";
import { usePlan } from "../projects/useProjects";
import { SORTS, VIEWS, filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "../threads/inventoryView";
import { useChoice } from "../threads/useChoice";
import { useWants } from "../stash/useWants";
import type { FabricWant } from "@/core/stash/wants";
import { stashOf } from "@/editor/stash";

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
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  const [own, setOwn] = useState<Fabric[] | null>(() => ownFabrics.peek() ?? null);
  const [failed, setFailed] = useState(false);
  const [maker, setMaker] = useState<string | null>(null);
  const [article, setArticle] = useState<string | null>(null);
  const [view, setView] = useChoice<InventoryView>("fabricsView", VIEWS, "gallery");
  const [sort, setSort] = useChoice<InventorySort>("fabricsSort", SORTS, "code");
  const [query, setQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [inPatterns, setInPatterns] = useState(false);
  /** Which designs are set to each fabric (In my designs); null: not read yet. */
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekFabricUses() ?? null);
  /** One of my stash's filters (SPEC §15.78): in it, to buy, set aside, free. */
  const [stashFilter, setStashFilter] = useState<FabricFilter | null>(null);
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
  const [family, setFamily] = useState<Family | null>(null);
  const loadOwn = () => {
    void ownFabrics.list().then((list) => (list ? setOwn(list) : setFailed(true)));
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    if (!u) return;
    loadOwn();
    void lib.fabricUses().then(setUses);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);

  const all = useMemo(() => [...FABRICS, ...(own ?? [])], [own]);
  const items = useMemo(() => all.map((f, i) => asItem(f, i, locale)), [all, locale]);
  const wants = useWants();
  const stashSets = useMemo(() => fabricFilters(stash.items, plan, wants.items?.values()), [stash.items, plan, wants.items]);
  // the stash only while stitching (SPEC §15.79)
  // (the role not known yet: taken as stitching, so the head has its controls from the first paint)
  const known = useRoleKnown("stitch");
  const stitching = useMode() === "stitch" && known !== "none";
  const byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;
  const byPatterns = inPatterns && !stitching;
  // a design names its fabric by the id it had then: an old maker's name is read as today's
  const usedIds = useMemo(() => {
    if (!uses) return null;
    const by = new Map<string, PatternSummary[]>();
    for (const [id, list] of uses) {
      const now = canonicalFabricId(id);
      by.set(now, [...(by.get(now) ?? []), ...list]);
    }
    return by;
  }, [uses]);
  /** Shopping is stitching's (BACKLOG B61): designing, that view is the compact list. */
  const shownView: InventoryView = view === "shopping" && !stitching ? "compact" : view;
  const shopping = stitching && shownView === "shopping";
  const orderReady = !!stash.items && !!plan && !!wants.items;
  /** The Stash view waits for the stash in its place. */
  const stashComing = stitching && shownView === "compact" && !stash.items && !stash.failed;
  /** By fabric: the projects that lack a piece of it, pieces on the list, pieces on their way. */
  const shopBy = useMemo(() => {
    const by = new Map<string, { lacking: { project: string; name: string; w: number; h: number }[]; wanted: FabricWant[]; coming: FabricStash[] }>();
    const of = (ref: string) => by.get(ref) ?? (by.set(ref, { lacking: [], wanted: [], coming: [] }), by.get(ref)!);
    for (const x of plan?.toBuy.fabrics ?? []) if (x.need.ref) of(x.need.ref).lacking.push({ project: x.project, name: plan!.projects.find((p) => p.project.id === x.project)?.project.name ?? "", w: x.need.w, h: x.need.h });
    for (const w of wants.items?.values() ?? []) if (w.what === "fabric") of(w.ref).wanted.push(w);
    for (const i of stash.items?.values() ?? []) if (i.what === "fabric" && i.ordered) of(i.ref).coming.push(i);
    return by;
  }, [plan, wants.items, stash.items]);
  const held = useHeld(shopping ? byStash : null, byStash ? stashSets[byStash] : null);
  const keep = (i: FabricItem) => (!ownOnly || !!i.own) && (!byPatterns || !!usedIds?.has(i.fabric.id)) && (!byStash || stashSets[byStash].has(i.fabric.id) || held.has(i.fabric.id));
  const kept = items.filter(keep);
  const quickOn = ownOnly || byPatterns || !!byStash;
  /** A design by its id, among those set to a fabric (a project's picture on the fabric's panel). */
  const patternOf = (id: string) => {
    for (const list of usedIds?.values() ?? []) for (const p of list) if (p.id === id) return p;
    return undefined;
  };
  const usedCount = usedIds ? items.filter((i) => usedIds.has(i.fabric.id)).length : null;
  const makers = useMemo(() => {
    const counts = new Map<string, number>(FABRIC_MAKERS.map((m) => [m, 0]));
    for (const [m, n] of countBy(kept, (i) => i.fabric.maker)) counts.set(m, n);
    return [...counts];
  }, [kept]);
  const articlesOf = (m: string) => countBy(kept, (i) => (i.fabric.maker === m ? seriesOf(i.entry) : null));
  const inArticle = maker && articlesOf(maker).some(([x]) => x === article) ? article : null;
  // "by number": article by article, each in its colours' order (the catalogue's); the other sorts as on Floss
  const filtered = filterItems(kept, { brand: maker, onlyMine: false, family, series: inArticle, query });
  const shown = sort === "code" ? [...filtered].sort((a, b) => a.entry.order - b.entry.order) : sortItems(filtered, sort);
  const clearFilters = () => {
    setQuery("");
    setFamily(null);
    setArticle(null);
    setOnlyMine(false);
    setInPatterns(false);
    setStashFilter(null);
  };
  /** How much of a fabric is in the stash, in words (none: not there). */
  const stashWords = (id: string) => stashShort(stashOf(stash.items, id));
  const stockDot = useStockDot();
  /** A tile's status against the projects. */
  const dot = (id: string) => stockDot(stocks.get(id) ?? noFabricStock(), stashWords(id));

  /** A fabric's note (core/notes): the fabric as a whole, in the stash or not. */
  const noteFor = (id: string) => notes.byRef.get(id) ?? "";
  return { tc, lib, session, isPending, allowed, u, own, setOwn, failed, setFailed, maker, setMaker, article, setArticle, view, setView, sort, setSort, query, setQuery, onlyMine, setOnlyMine, inPatterns, setInPatterns, usedCount, usedIds, patternOf, stashFilter, setStashFilter, plan, stash, stashShort, stashWords, noteFor, dot, piecesByRef, stocks, projectNames, family, setFamily, loadOwn, all, items, wants, stashSets, stitching, byStash, ownOnly, shownView, shopping, orderReady, stashComing, shopBy, keep, kept, quickOn, makers, articlesOf, inArticle, filtered, shown, clearFilters };
}

export type FabricList = ReturnType<typeof useFabricList>;
