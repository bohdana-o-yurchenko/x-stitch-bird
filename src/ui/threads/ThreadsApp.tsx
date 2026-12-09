"use client";

import { ListHead, viewSwitchClass } from "../common/ListHead";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { FAMILIES, FAMILY_HEX, seriesChoices, seriesOf, type Family } from "@/core/catalog/colourInfo";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import type { CustomColor } from "@/core/pattern/types";
import type { PatternSummary } from "@/editor/types";
import { createLibrary } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { missingByRef } from "@/core/projects/plan";
import { EmptyPanel } from "./EmptyPanel";
import { EmptyState } from "../common/EmptyState";
import { showToast } from "../common/PageToast";
import { StashControls } from "../stash/StashControls";
import { GoTo, ManagerRow } from "../stash/StashManager";
import { LateOrders } from "../stash/LateOrders";
import { StashFileMenu } from "../stash/StashFile";
import { needIn, ShopRow } from "../stash/ShopControls";
import { useWants } from "../stash/useWants";
import { Icon } from "../common/Icon";
import { libraryColor } from "@/core/catalog/catalog";
import { wantUnitOf } from "@/core/stash/wants";
import { ColourPanel } from "./ColourPanel";
import { countBy, MaterialsNav } from "./MaterialsNav";
import { SORTS, VIEWS, filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "./inventoryView";
import { ThreadDialog } from "./ThreadDialog";
import { formSeries, savedSeries, type ThreadFields } from "./ThreadForm";
import { ThreadList } from "./ThreadList";
import { useWide } from "./useWide";
import { remembered, useChoice } from "./useChoice";
import { stashOf } from "@/editor/stash";
import { ColourProjects, StashNote, StashSection, useStashShort } from "../stash/StashSection";
import { useMode } from "../account/mode";
import { STASH_FILTERS, stashFilters, type StashFilter } from "../stash/stashFilters";
import { usePlan } from "../projects/useProjects";
import { useStash } from "../stash/useStash";
import s from "./threads.module.css";
import { AsyncView, Button, ButtonGroup, controlClass, fieldClass, GroupItem, Loading, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";
import { NAME } from "@/core/text/limits";

/** Built-in brands: your threads and beads can be added to them, but they can't be renamed or deleted. */
const BUILT_IN = new Set([...BUILT_IN_THREAD_BRANDS, ...Object.keys(BEAD_CATALOGUES)]);

/** The form: a colour of one's own changed, a copy, or a new one — in the brand and series being looked at. */
type Editing = { kind: "thread" | "bead"; thread?: CustomColor; brand?: string; series?: string; copyOf?: CustomColor } | null;

/** One's own colours that couldn't be read: none — the catalogue still shows. */
const NONE_OWN: readonly CustomColor[] = [];
const NONE: StashItem[] = [];

const newId = () => `custom:${Math.random().toString(36).slice(2, 10)}`;

/**
 * Floss and Beads (SPEC §15.28, §15.57), signed in: the whole catalogue of every brand with your own colours among
 * them (a dot marks them; "Only mine" leaves just those) — searched, filtered by colour family (and for beads by
 * series), sorted. Any colour can be duplicated into one of your own; your own are changed or deleted. Picking one
 * shows its panel. Your own brands can be renamed or deleted.
 */
export default function ThreadsApp({ kind }: { kind: "thread" | "bead" }) {
  const t = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const ts = useTranslations("stash");
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // what this tab read last: the page is drawn with it at once (read again quietly below)
  const [threads, setThreads] = useState<CustomColor[] | null>(() => lib.peekThreads() ?? null);
  const [failed, setFailed] = useState(false);
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const builtIn = Object.keys(catalogues);
  const [brand, setBrand] = useState<string | null>(builtIn[0]!);
  const [view, setView] = useChoice<InventoryView>(`stitchwork.${kind}sView`, VIEWS, "gallery");
  const [sort, setSort] = useChoice<InventorySort>(`stitchwork.${kind}sSort`, SORTS, "code");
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
  const [picked, setPicked] = useState<string | null>(() => remembered(`stitchwork.${kind}sPicked`));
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
      localStorage.setItem(`stitchwork.${kind}sPicked`, e.id);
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
      localStorage.setItem(`stitchwork.${kind}sPicked`, c.id);
    } catch {}
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector(`[data-colour="${CSS.escape(c.id)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })));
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
    if (brand === b) setBrand(builtIn[0]!);
  };

  const brandChoices = (k: "thread" | "bead") => [...new Set([...(brand && k === kind ? [brand] : []), ...(k === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES)), ...(threads ?? []).filter((c) => c.kind === k).map((c) => c.brand)])];

  // signed out there is only the editor (SPEC §15.39)
  if (!allowed) return null;
  return (
    <div className={cx(home.page, s.page)}>
      <main className={cx(home.main, s.main)}>
          <div className={s.layout}>
            <MaterialsNav
              quick={[
                ...(stitching ? [] : [
                  { id: "only-mine", label: t("onlyMine"), on: ownOnly, set: setOnlyMine, count: mine.length },
                  { id: "in-patterns", label: t("inMyPatterns"), on: inPatterns, set: setInPatterns, count: usedCount ?? (inPatterns ? "…" : "") },
                ]),
              ]}
              stash={!stitching ? undefined : {
                title: ts("filtersTitle"),
                items: STASH_FILTERS.filter((f) => f === "in" || stash.level !== "none").map((f) => ({
                  id: f === "in" ? "in-stash" : `stash-${f}`, label: ts(`filter_${f}`), on: stashFilter === f, set: (on: boolean) => setStashFilter(on ? f : null),
                  count: stash.items ? stashSets[f].size : "…",
                })),
              }}
              brands={brands}
              brand={brand}
              onBrand={pickBrand}
              seriesOf={(b) => (b === brand ? branches : seriesOfBrand(b))}
              series={inSeries}
              onSeries={setSeries}
              filtering={ownOnly || byPatterns || !!byStash}
              tools={(b) => (BUILT_IN.has(b) ? null : { rename: () => setBrandAction({ kind: "rename", brand: b }), remove: () => setBrandAction({ kind: "delete", brand: b }) })}
            />
            <section className={s.listSide}>
              <ListHead title={<>{brand ?? t("allBrands")}{inSeries && <span className={s.subtitle}> · {inSeries}</span>}</>} count={shown.length} className={s.listHead}>
                {/* the Stash view: Go to a number, in the head's free room */}
                {manager && <GoTo kind={kind} shown={shown} />}
                <ButtonGroup mode="pressed" className={viewSwitchClass} label={t("view")}>
                  {VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => (
                    <GroupItem key={v} on={shownView === v} onClick={() => {
                      setView(v);
                      if (v === "shopping" && !stashFilter) setStashFilter("buy");
                    }} testId={`view-${v}`}>
                      {v === "shopping" && <Icon name="cart" size={13} className={s.viewIcon} />}
                      {t(v === "compact" && stitching ? "view_manager" : `view_${v}`)}
                    </GroupItem>
                  ))}
                </ButtonGroup>
                {stitching && <StashFileMenu kind={kind} />}
                <Button variant="primary" onClick={() => setEditing({ kind, brand: brand ?? builtIn[0], ...(inSeries ? { series: inSeries } : {}) })}>{t(kind === "thread" ? "addThread" : "addBead")}</Button>
              </ListHead>
              <div className={s.tools} data-testid="thread-filters">
                <SearchField size="md" label={tc(kind === "thread" ? "searchFor.floss" : "searchFor.beads")} title={t(kind === "thread" ? "search" : "searchBeads")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="thread-search" />
                <div className={cx(s.families, family && s.picked)} role="group" aria-label={t("families")}>
                  {FAMILIES.map((f) => (
                    <button key={f} type="button" className={cx(s.family, family === f && s.on)} style={{ background: FAMILY_HEX[f] }} title={t(`family_${f}`)} aria-label={t(`family_${f}`)} aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)} data-family={f} />
                  ))}
                  {family && (
                    <button type="button" className={s.familyName} onClick={() => setFamily(null)} title={t("clearFamily")}>
                      {t(`family_${family}`)}
                      <span aria-hidden>✕</span>
                    </button>
                  )}
                </div>
                <span className={home.spacer} />
                {/* on a phone the series aren't a branch of the brands: a choice here */}
                {branches.length > 0 && (
                  <Select size="md" className={s.seriesSelect} label={t("series")} value={inSeries ?? ""} onChange={(v) => setSeries(v || null)}>
                    <option value="">{t("allSeries")}</option>
                    {branches.map(([x, c]) => <option key={x} value={x}>{`${x} (${c})`}</option>)}
                  </Select>
                )}
                <Select size="md" label={t("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)} testId="thread-sort">
                  {SORTS.map((o) => <option key={o} value={o}>{t(`sort_${o}`)}</option>)}
                </Select>
              </div>
              {stitching && <LateOrders />}
              <div className={s.scroll} data-testid="thread-scroll">
              {/* one's own colours, then the list: the list's place while they come (and while the patterns are read) */}
              <AsyncView data={byPatterns && !uses ? null : threads} failed={failed && !(byPatterns && !uses)} fallback={NONE_OWN}
                errorTitle={t("unreachable")} retryLabel={tc("tryAgain")} onRetry={() => { setFailed(false); loadOwn(); }}
                skeleton={<>{byPatterns && threads && <Loading>{t("readingPatterns")}</Loading>}{shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}</>}>
                {() => (
                  <>
              {(threads || failed) && !shown.length && !(byPatterns && !uses) && (
                <EmptyState testId="list-empty"
                  title={ownOnly && threads && !mine.length ? t("emptyTitle") : byPatterns && !usedCount ? t("noneInPatterns") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : t("noMatch")}
                  hint={ownOnly && threads && !mine.length ? t(kind === "thread" ? "empty" : "emptyBeads") : t("noMatchHint")}>
                  <div className={home.emptyButtons}>
                    <Button onClick={clearFilters}>{t("clearFilters")}</Button>
                  </div>
                </EmptyState>
              )}
              {/* a first visit: the list waits for your own colours, so it doesn't reorder when they come */}
              {(threads || failed) && shown.length > 0 && <ThreadList items={shown} view={shownView === "shopping" ? "compact" : shownView} picked={pickedItem?.entry.id ?? null} onPick={(i) => show(i.entry)} onDuplicate={(i) => setEditing({ kind, copyOf: ownOf(i.own) ?? asCustom(i.entry) })}
                stash={stash.items ? (i) => stashShort(stashOf(stash.items, i.entry.id)) : undefined}
                controls={shopping ? (i) => {
                  const b = buyByRef.get(i.entry.id), e = libraryColor(i.entry.id) ?? i.entry;
                  const coming = (stashByRef.get(i.entry.id) ?? NONE).find((x) => x.what === kind && x.ordered) as ThreadStash | BeadStash | undefined;
                  return <ShopRow refId={i.entry.id} kind={kind} lacks={b?.short ?? 0} need={needIn(wantUnitOf(kind, e), b)} projects={b?.projects ?? []} coming={coming} canEdit={stash.level === "use"} />;
                }
                  : manager ? (i) => <ManagerRow entry={i.entry} kind={kind} items={stashByRef.get(i.entry.id) ?? NONE} held={plan?.held.get(i.entry.id)} missing={missing.get(i.entry.id)} canEdit={stash.level === "use"} />
                  : stitching && stash.items ? (i) => <StashControls entry={i.entry} kind={kind} items={stashByRef.get(i.entry.id) ?? NONE} held={plan?.held.get(i.entry.id)} missing={missing.get(i.entry.id)} canEdit={stash.level === "use"} /> : undefined} />}
                  </>
                )}
              </AsyncView>
              </div>
            </section>
            {wide && !pickedItem && <EmptyPanel round={kind === "bead"} />}
            {panelShown && pickedItem && (
              <ColourPanel
                item={pickedItem}
                sheet={!wide}
                pool={pool}
                uses={uses}
                preview={lib.previewUrl}
                onPick={show}
                onClose={() => setSheetOpen(false)}
                onDuplicate={() => setEditing({ kind, copyOf: pickedItem.own ?? asCustom(pickedItem.entry) })}
                onEdit={pickedItem.own ? () => setEditing({ kind, thread: pickedItem.own! }) : undefined}
                onDelete={pickedItem.own ? () => setDeleting(pickedItem.own) : undefined}
                extra={stitching ? <StashSection refId={pickedItem.entry.id} entry={pickedItem.entry} kind={kind} /> : <StashNote refId={pickedItem.entry.id} kind={kind} />}
                projects={stitching ? <ColourProjects refId={pickedItem.entry.id} kind={kind} lib={lib} patternOf={patternOf} /> : undefined}
              />
            )}
          </div>
      </main>
      <HomeFooter />

      {editing && (
        <ThreadDialog
          kind={editing.kind}
          brands={brandChoices(editing.kind)}
          seriesOf={(b) => seriesChoices(editing.kind, b, mine)}
          key={editing.thread?.id ?? (editing.copyOf ? `copy:${editing.copyOf.id}` : "new")}
          initial={editing.thread ? { brand: editing.thread.brand, code: editing.thread.code, name: editing.thread.name === editing.thread.code ? "" : editing.thread.name, hex: editing.thread.hex, series: formSeries(editing.thread.series) }
            : editing.copyOf ? { brand: editing.copyOf.brand, code: "", name: editing.copyOf.name === editing.copyOf.code ? "" : editing.copyOf.name, hex: editing.copyOf.hex, series: formSeries(editing.copyOf.series) }
            : { brand: editing.brand ?? "", code: "", name: "", hex: "#7A9CC6", series: editing.series ?? "" }}
          editing={!!editing.thread}
          onSave={(f) => save(f)}
          onDelete={editing.thread ? () => {
            setDeleting(editing.thread!);
            setEditing(null);
          } : undefined}
          onDuplicate={editing.thread ? () => setEditing({ kind: editing.kind, copyOf: editing.thread }) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <Modal title={t("deleteTitle", { brand: deleting.brand, code: deleting.code })} onClose={() => setDeleting(null)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: () => remove(deleting) }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
      {brandAction?.kind === "rename" && <RenameBrand from={brandAction.brand} onClose={() => setBrandAction(null)} onRename={(to) => renameBrand(brandAction.brand, to)} />}
      {brandAction?.kind === "delete" && (
        <Modal title={t("deleteBrandTitle", { brand: brandAction.brand })} onClose={() => setBrandAction(null)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: () => deleteBrand(brandAction.brand) }]}>
          <p>{t("deleteBrandBody", { count: mine.filter((c) => c.brand === brandAction.brand).length })}</p>
        </Modal>
      )}
    </div>
  );
}

/** Room for the colour's panel as a column of its own (else it's a sheet from the bottom). */
/** A catalogue colour as the start of one of your own (Duplicate). */
// a catalogue colour as one's own: its series too (DMC's line, Mill Hill's series, Preciosa's glass)
const asCustom = (e: ColorEntry): CustomColor => {
  const series = seriesOf(e);
  return { id: e.id, kind: e.kind === "bead" ? "bead" : "thread", brand: e.brand, code: e.code, name: e.name, hex: e.hex, ...(series ? { series } : {}) };
};

function RenameBrand({ from, onClose, onRename }: { from: string; onClose: () => void; onRename: (to: string) => Promise<void> }) {
  const t = useTranslations("threadsPage");
  const [name, setName] = useState(from);
  return (
    <Modal title={t("renameBrand", { brand: from })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onRename(name) }]}>
      <label className={fieldClass}>
        {t("brandName")}
        <input className={controlClass()} autoFocus maxLength={NAME} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <p className={ui.hint}>{t("renameBody")}</p>
    </Modal>
  );
}
