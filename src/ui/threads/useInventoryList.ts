"use client";

import { useEffect, useMemo, useState } from "react";
import { useNotes } from "../stash/useNotes";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { useStockDot } from "../stash/useStockWords";
import { noStock, colourStocks } from "@/core/stash/views";
import { seriesOf, type Family } from "@/core/catalog/colourInfo";
import { makeColor } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { PatternSummary } from "@/editor/types";
import { createLibrary } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";
import type { StashItem } from "@/core/stash/stash";
import { useWants } from "../stash/useWants";
import { SORTS, VIEWS, countBy, filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import { useChoice } from "../hooks/useChoice";
import { useStashShort } from "../stash/StashSection";
import { useMode } from "../account/mode";
import { useRoleKnown } from "../account/useRole";
import { stashFilters, type StashFilter } from "@/core/stash/filters";
import { useHeld } from "../stash/useHeld";
import { usePlan } from "../projects/useProjects";
import { useStash } from "../stash/useStash";
import { stashOf } from "@/editor/stash";

/** The form: a colour of one's own changed, a copy, or a new one — in the brand and series being looked at. */
export type Editing = { kind: "thread" | "bead"; thread?: CustomColor; brand?: string; series?: string; copyOf?: CustomColor } | null;


/**
 * What Floss and Beads list (mobile plan 2.3): the whole catalogue with one's own colours among it, what is filtered
 * (brand, series, family, search, the stash's filters), sorted, the stash by colour, what to buy. Without the colour
 * picked (`useColourPanel`) and the editing of one's own colours (`useOwnColourEdits`).
 */
export function useInventoryList(kind: "thread" | "bead") {
  const tc = useTranslations("common");
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // what this tab read last: the page is drawn with it at once (read again quietly below)
  const [threads, setThreads] = useState<CustomColor[] | null>(() => lib.peekThreads() ?? null);
  const [failed, setFailed] = useState(false);
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const builtIn = Object.keys(catalogues);
  const [brand, setBrand] = useState<string | null>(null);
  const [view, setView] = useChoice<InventoryView>(`${kind}sView`, VIEWS, "gallery");
  const [sort, setSort] = useChoice<InventorySort>(`${kind}sSort`, SORTS, "code");
  const [query, setQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [inPatterns, setInPatterns] = useState(false);
  /** One of my stash's filters (SPEC §15.78): in it, to buy, on its way, set aside, free, used up. */
  const [stashFilter, setStashFilter] = useState<StashFilter | null>(null);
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
  const [family, setFamily] = useState<Family | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekColourUses() ?? null);
  /** The quick filters, over every brand: your own; used in your patterns. */
  const wants = useWants();
  const wantsList = useMemo(() => [...(wants.items?.values() ?? [])], [wants.items]);
  const stashSets = useMemo(() => stashFilters(kind, stash.items, plan, wantsList), [kind, stash.items, plan, wantsList]);
  // design: which patterns use what; stitching: the stash (SPEC §15.79)
  const mode = useMode();
  // (the role not known yet: taken as stitching, so the head has its controls from the first paint)
  const known = useRoleKnown("stitch");
  const stitching = mode === "stitch" && known !== "none";
  const byPatterns = inPatterns && !stitching, byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;
  /** Shopping is stitching's: designing, that view is the compact list. */
  const shownView: InventoryView = view === "shopping" && !stitching ? "compact" : view;
  /** The Stash view (BACKLOG B61): stitching, − / + and the amount typed into. */
  const manager = stitching && shownView === "compact" && !!stash.items;
  /** The Ordering view: what's to order and what's on its way. */
  const shopping = stitching && shownView === "shopping";
  /** Its rows need the stash, the projects and the list. */
  const orderReady = !!stash.items && !!plan && !!wants.items;
  /** The Stash view waits for the stash in its place. */
  const stashComing = stitching && shownView === "compact" && !stash.items && !stash.failed;
  /** What's to buy of each colour of this kind, for all open projects. */
  const buyByRef = useMemo(() => {
    const by = new Map<string, { short: number; skeins?: number; packs?: number; beads?: number; projects: string[] }>();
    const name = (id: string) => plan?.projects.find((p) => p.project.id === id)?.project.name ?? "";
    if (kind === "thread") for (const x of plan?.toBuy.threads ?? []) by.set(x.need.ref, { short: x.metres, skeins: x.skeins, projects: x.projects.map(name) });
    else for (const x of plan?.toBuy.beads ?? []) by.set(x.need.ref, { short: x.beads, packs: x.packs, beads: x.beads, projects: x.projects.map(name) });
    return by;
  }, [plan, kind]);
  const held = useHeld(shopping ? byStash : null, byStash ? stashSets[byStash] : null);
  const keep = (i: Item) => (!ownOnly || !!i.own) && (!byPatterns || !!uses?.has(i.entry.id)) && (!byStash || stashSets[byStash].has(i.entry.id) || held.has(i.entry.id));
  const loadOwn = () => {
    void lib.threads().then((list) => (list ? setThreads(list) : setFailed(true)));
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    if (!u) return;
    loadOwn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);

  const mine = useMemo(() => (threads ?? []).filter((c) => c.kind === kind), [threads, kind]);
  // the catalogue, your own after it
  const items = useMemo<Item[]>(() => [
    ...Object.values(catalogues).flat().map((entry) => ({ entry, own: null })),
    ...mine.map((c, i) => ({ entry: makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 1e6 + i, ...(c.series ? { series: c.series } : {}) }), own: c })),
  ], [catalogues, mine]);
  /** Each colour's stash against what the queue's projects need. */
  const stocks = useMemo(() => {
    const own = new Map(mine.map((c) => [c.id, c]));
    return colourStocks(kind, plan, stash.items?.values() ?? [], (ref) => libraryColor(ref) ?? own.get(ref));
  }, [kind, plan, stash.items, mine]);
  const brands = useMemo(() => {
    const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
    for (const i of items) if (keep(i)) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => (builtIn.includes(a) ? builtIn.indexOf(a) : 99) - (builtIn.includes(b) ? builtIn.indexOf(b) : 99) || a.localeCompare(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ownOnly, byPatterns, uses, builtIn, byStash, stashSets, held]);
  // a bead brand's series (Mill Hill's series, Preciosa's glass): its branches in the brand list
  const seriesOfBrand = (b: string) => {
    const list = countBy(items, (i) => (i.entry.brand === b && keep(i) ? seriesOf(i.entry) : null));
    return list.length > 1 ? list : [];
  };
  const branches = brand ? seriesOfBrand(brand) : [];
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const shown = sortItems(filterItems(items.filter(keep), { brand, onlyMine: false, family, series: inSeries, query }), sort);
  const usedCount = uses ? items.filter((i) => uses.has(i.entry.id)).length : null;
  const pickBrand = (b: string | null) => {
    if (b !== brand) setQuery("");
    setBrand(b);
    setSeries(null);
  };
  const clearFilters = () => {
    setQuery("");
    setFamily(null);
    setSeries(null);
    setOnlyMine(false);
    setInPatterns(false);
    setStashFilter(null);
  };

  /** How much of a colour is in the stash, in words (none: not there). */
  /** A colour's note (core/notes): the colour as a whole, in the stash or not. */
  const noteFor = (id: string) => notes.byRef.get(id) ?? "";
  const stashWords = (id: string) => stashShort(stashOf(stash.items, id));
  const stockDot = useStockDot();
  /** A tile's status against the projects. */
  const dot = (id: string) => stockDot(stocks.get(id) ?? noStock(), stashWords(id));

  return { tc, lib, session, isPending, allowed, u, threads, setThreads, failed, setFailed, catalogues, builtIn, brand, setBrand, view, setView, sort, setSort, query, setQuery, onlyMine, setOnlyMine, inPatterns, setInPatterns, stashFilter, setStashFilter, plan, stash, stashShort, stashWords, noteFor, dot, stashByRef, stocks, family, setFamily, series, setSeries, uses, setUses, wants, wantsList, stashSets, mode, stitching, byPatterns, byStash, ownOnly, shownView, manager, shopping, orderReady, stashComing, buyByRef, keep, loadOwn, mine, items, brands, seriesOfBrand, branches, inSeries, shown, usedCount, pickBrand, clearFilters };
}

export type InventoryList = ReturnType<typeof useInventoryList>;
