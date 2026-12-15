"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { seriesOf, type Family } from "@/core/catalog/colourInfo";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import type { CustomColor } from "@/core/pattern/types";
import type { PatternSummary } from "@/editor/types";
import { createLibrary } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";
import type { StashItem } from "@/core/stash/stash";
import { missingByRef } from "@/core/projects/plan";
import { showToast } from "../common/PageToast";
import { useWants } from "../stash/useWants";
import { countBy } from "./MaterialsNav";
import { SORTS, VIEWS, filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "./inventoryView";
import { savedSeries, type ThreadFields } from "./ThreadForm";
import { useWide } from "./useWide";
import { remembered, useChoice } from "./useChoice";
import { useStashShort } from "../stash/StashSection";
import { useMode } from "../account/mode";
import { stashFilters, type StashFilter } from "../stash/stashFilters";
import { usePlan } from "../projects/useProjects";
import { useStash } from "../stash/useStash";
import { local } from "@/core/storageKey";
import { revealRow } from "./useWindowed";

/** The form: a colour of one's own changed, a copy, or a new one — in the brand and series being looked at. */
export type Editing = { kind: "thread" | "bead"; thread?: CustomColor; brand?: string; series?: string; copyOf?: CustomColor } | null;

const newId = () => `custom:${Math.random().toString(36).slice(2, 10)}`;

/**
 * Floss and Beads without their layout (mobile plan 2.3): the whole catalogue with one's own colours among it, what is
 * filtered (brand, series, family, search, the stash's filters), sorted, the stash by colour, what to buy, the colour
 * picked and the editing of one's own colours. The laptop's page and the phone's screens both lay this out.
 */
export function useInventoryPage(kind: "thread" | "bead") {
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
  // the Shopping view opens on "to buy" (the side panel's filter; off: the whole catalogue)
  const [stashFilter, setStashFilter] = useState<StashFilter | null>(() => (view === "shopping" ? "buy" : null));
  const plan = usePlan();
  const stash = useStash();
  const stashShort = useStashShort();
  const missing = useMemo(() => missingByRef(plan), [plan]);
  /** The stash by colour: looked up for every row of the list. */
  const stashByRef = useMemo(() => {
    const by = new Map<string, StashItem[]>();
    for (const i of stash.items?.values() ?? []) by.set(i.ref, [...(by.get(i.ref) ?? []), i]);
    return by;
  }, [stash.items]);
  const [family, setFamily] = useState<Family | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(() => remembered(`${kind}sPicked`));
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekColourUses() ?? null);
  /** The quick filters, over every brand: your own; used in your patterns. */
  const wants = useWants();
  const wantsList = useMemo(() => [...(wants.items?.values() ?? [])], [wants.items]);
  const stashSets = useMemo(() => stashFilters(kind, stash.items, plan, wantsList), [kind, stash.items, plan, wantsList]);
  // design: which patterns use what; stitching: the stash (SPEC §15.79)
  const mode = useMode();
  const stitching = mode === "stitch" && stash.level !== "none";
  const byPatterns = inPatterns && !stitching, byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;
  /** Shopping is stitching's: designing, that view is the compact list. */
  const shownView: InventoryView = view === "shopping" && !stitching ? "compact" : view;
  /** The Stash view (BACKLOG B61): stitching, − / + and the amount typed into. */
  const manager = stitching && shownView === "compact" && !!stash.items;
  /** The Shopping view (BACKLOG B61): what's to buy, on the list, on its way — or the whole catalogue. */
  const shopping = stitching && shownView === "shopping" && !!stash.items;
  /** What's to buy of each colour of this kind, for all open projects. */
  const buyByRef = useMemo(() => {
    const by = new Map<string, { short: number; skeins?: number; packs?: number; beads?: number; projects: string[] }>();
    const name = (id: string) => plan?.projects.find((p) => p.project.id === id)?.project.name ?? "";
    if (kind === "thread") for (const x of plan?.toBuy.threads ?? []) by.set(x.need.ref, { short: x.metres, skeins: x.skeins, projects: x.projects.map(name) });
    else for (const x of plan?.toBuy.beads ?? []) by.set(x.need.ref, { short: x.beads, packs: x.packs, beads: x.beads, projects: x.projects.map(name) });
    return by;
  }, [plan, kind]);
  const keep = (i: Item) => (!ownOnly || !!i.own) && (!byPatterns || !!uses?.has(i.entry.id)) && (!byStash || stashSets[byStash].has(i.entry.id));
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<CustomColor | null>(null);
  const [brandAction, setBrandAction] = useState<{ kind: "rename" | "delete"; brand: string } | null>(null);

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
  const brands = useMemo(() => {
    const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
    for (const i of items) if (keep(i)) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => (builtIn.includes(a) ? builtIn.indexOf(a) : 99) - (builtIn.includes(b) ? builtIn.indexOf(b) : 99) || a.localeCompare(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ownOnly, byPatterns, uses, builtIn, byStash, stashSets]);
  // a bead brand's series (Mill Hill's series, Preciosa's glass): its branches in the brand list
  const seriesOfBrand = (b: string) => {
    const list = countBy(items, (i) => (i.entry.brand === b && keep(i) ? seriesOf(i.entry) : null));
    return list.length > 1 ? list : [];
  };
  const branches = brand ? seriesOfBrand(brand) : [];
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const shown = sortItems(filterItems(items.filter(keep), { brand, onlyMine: false, family, series: inSeries, query }), sort);
  const usedCount = uses ? items.filter((i) => uses.has(i.entry.id)).length : null;
  // the panel shows the colour looked at last (kept in this browser), else the list's first
  const pickedItem = (picked ? items.find((i) => i.entry.id === picked) : undefined) ?? shown[0] ?? null;
  const pool = pickedItem ? items.filter((i) => i.entry.brand === pickedItem.entry.brand).map((i) => i.entry) : [];
  const wide = useWide();
  // a project's pattern, for its picture: from what's known of my patterns (which use which colour)
  const patternOf = (id: string) => {
    for (const list of uses?.values() ?? []) for (const p of list) if (p.id === id) return p;
    return undefined;
  };
  /** "Used in your patterns" asked for once per visit (kept for the tab, so shown at once next time). */
  const asked = useRef(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const panelShown = !!pickedItem && (wide || sheetOpen);
  // which patterns use what: read once, the first time the panel shows
  useEffect(() => {
    if ((panelShown || inPatterns) && threads && !asked.current) {
      asked.current = true;
      void lib.colourUses().then(setUses);
    }
  }, [panelShown, inPatterns, threads, lib]);
  const show = (e: ColorEntry) => {
    setPicked(e.id);
    setSheetOpen(true);
    try {
      local.set(`${kind}sPicked`, e.id);
    } catch {}
  };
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
  const ownOf = (c: CustomColor | null) => c ?? undefined;

  const save = async (f: ThreadFields) => {
    if (!editing) return;
    const c: CustomColor = { ...(editing.thread ?? { id: newId(), kind: editing.kind }), brand: f.brand, code: f.code, name: f.name || f.code, hex: f.hex };
    const series = savedSeries(editing.kind, f);
    if (series) c.series = series;
    else delete c.series;
    if (!(await lib.saveThread(c))) return void showToast(tc("notSaved"));
    setThreads((list) => [...(list ?? []).filter((x) => x.id !== c.id), c]);
    setEditing(null);
    // the new colour picked and in view: its brand shown (a new brand too), nothing filtering it out
    if (brand !== null && brand !== c.brand) pickBrand(c.brand);
    if (!editing.thread) clearFilters();
    // …and in its series, when the brand shows its series
    if (!editing.thread || series) setSeries(c.series ?? null);
    setPicked(c.id);
    setSheetOpen(true);
    try {
      local.set(`${kind}sPicked`, c.id);
    } catch {}
    // once the list shows it (filters cleared): scrolled to — drawn first, as the list draws only what's in view
    requestAnimationFrame(() => requestAnimationFrame(() => revealRow(c.id)));
  };
  const remove = async (c: CustomColor) => {
    if (!(await lib.removeThread(c.id))) {
      showToast(tc("notSaved"));
      return false;
    }
    setThreads((list) => (list ?? []).filter((x) => x.id !== c.id));
    if (picked === c.id) setPicked(null);
  };
  const renameBrand = async (from: string, to: string) => {
    const name = to.trim();
    if (!name || name === from) return;
    const moved = mine.filter((c) => c.brand === from).map((c) => ({ ...c, brand: name }));
    const saved = await Promise.all(moved.map((c) => lib.saveThread(c)));
    if (saved.some((ok) => !ok)) showToast(tc("notSaved"));
    setThreads((list) => (list ?? []).map((c) => (c.kind === kind && c.brand === from ? { ...c, brand: name } : c)));
    if (brand === from) setBrand(name);
  };
  const deleteBrand = async (b: string) => {
    const gone = await Promise.all(mine.filter((x) => x.brand === b).map((c) => lib.removeThread(c.id)));
    if (gone.some((ok) => !ok)) showToast(tc("notSaved"));
    setThreads((list) => (list ?? []).filter((c) => !(c.kind === kind && c.brand === b)));
    if (brand === b) setBrand(null);
  };

  const brandChoices = (k: "thread" | "bead") => [...new Set([...(brand && k === kind ? [brand] : []), ...(k === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES)), ...(threads ?? []).filter((c) => c.kind === k).map((c) => c.brand)])];

  return { tc, lib, session, isPending, allowed, u, threads, setThreads, failed, setFailed, catalogues, builtIn, brand, setBrand, view, setView, sort, setSort, query, setQuery, onlyMine, setOnlyMine, inPatterns, setInPatterns, stashFilter, setStashFilter, plan, stash, stashShort, missing, stashByRef, family, setFamily, series, setSeries, picked, setPicked, uses, setUses, wants, wantsList, stashSets, mode, stitching, byPatterns, ownOnly, shownView, manager, shopping, buyByRef, keep, editing, setEditing, deleting, setDeleting, brandAction, setBrandAction, loadOwn, mine, items, brands, seriesOfBrand, branches, inSeries, shown, usedCount, pickedItem, pool, wide, patternOf, asked, sheetOpen, setSheetOpen, panelShown, show, pickBrand, clearFilters, ownOf, save, remove, renameBrand, deleteBrand, brandChoices, byStash };
}
