"use client";

import { ListHead, viewSwitchClass } from "../common/ListHead";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX, seriesOf, type Family } from "@/core/catalog/colourInfo";
import { articleName, fabricTitle, FABRIC_MAKERS, FABRIC_TYPES, FABRICS, fabricEntry, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { newOwnFabricId } from "@/core/fabrics/own";
import { ownFabrics } from "@/editor/fabrics";
import { createLibrary } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { Modal, cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import type { FabricStash } from "@/core/stash/stash";
import { FabricStashControls } from "../stash/StashControls";
import { missingByRef } from "@/core/projects/plan";
import { EmptyPanel } from "../threads/EmptyPanel";
import { EmptyState } from "../common/EmptyState";
import { showToast } from "../common/PageToast";
import { countBy, MaterialsNav } from "../threads/MaterialsNav";
import { stashOf } from "@/editor/stash";
import { StashNote, StashSection, useStashShort } from "../stash/StashSection";
import { useMode } from "../account/mode";
import { useStash } from "../stash/useStash";
import { FABRIC_FILTERS, fabricFilters, type FabricFilter } from "../stash/stashFilters";
import { usePlan } from "../projects/useProjects";
import { SORTS, VIEWS, filterItems, sortItems, type InventorySort, type InventoryView, type Item } from "../threads/inventoryView";
import { ThreadList, UNKNOWN_SWATCH } from "../threads/ThreadList";
import { remembered, useChoice } from "../threads/useChoice";
import { useWide } from "../threads/useWide";
import s from "../threads/threads.module.css";
import { FabricDialog, type FabricFields } from "./FabricDialog";
import { FabricPanel } from "./FabricPanel";
import { QuickPiece } from "./QuickPiece";
import { FabricShopRow, ShopBar } from "../stash/ShopControls";
import { useWants } from "../stash/useWants";
import { Icon } from "../common/Icon";
import type { FabricWant } from "@/core/stash/wants";
import { LateOrders } from "../stash/LateOrders";
import { StashFileMenu } from "../stash/StashFile";
import { AsyncView, Button, ButtonGroup, GroupItem, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";

const NONE: FabricStash[] = [];

export type FabricItem = Item<Fabric> & { fabric: Fabric };

const asItem = (fabric: Fabric, order: number): FabricItem => ({ entry: fabricEntry(fabric, order), own: fabric.own ? fabric : null, fabric });

/**
 * Fabrics (SPEC §15.69), signed in: every maker's fabric in each of its colours, and your own — the same page as
 * Floss and Beads: makers on the left with their articles as branches, the list (gallery or compact) with search,
 * colour family, type and count, and the picked fabric's panel. Any fabric can be duplicated into one of your own.
 */
/** No fabrics of one's own (they couldn't be read): the catalogue still shows. */
const NONE_OWN: readonly Fabric[] = [];

export default function FabricsApp() {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  const [own, setOwn] = useState<Fabric[] | null>(() => ownFabrics.peek() ?? null);
  const [failed, setFailed] = useState(false);
  const [maker, setMaker] = useState<string | null>(FABRIC_MAKERS[0] ?? null);
  const [article, setArticle] = useState<string | null>(null);
  const [view, setView] = useChoice<InventoryView>("stitchwork.fabricsView", VIEWS, "gallery");
  const [sort, setSort] = useChoice<InventorySort>("stitchwork.fabricsSort", SORTS, "code");
  const [query, setQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  /** One of my stash's filters (SPEC §15.78): in it, to buy, set aside, free. */
  const [stashFilter, setStashFilter] = useState<FabricFilter | null>(null);
  const plan = usePlan();
  const stash = useStash();
  const stashShort = useStashShort();
  const missing = useMemo(() => missingByRef(plan), [plan]);
  /** The stash's pieces by fabric: looked up for every row of the list. */
  const piecesByRef = useMemo(() => {
    const by = new Map<string, FabricStash[]>();
    for (const i of stash.items?.values() ?? []) if (i.what === "fabric" && !i.ordered) by.set(i.ref, [...(by.get(i.ref) ?? []), i]);
    return by;
  }, [stash.items]);
  const ts = useTranslations("stash");
  const [family, setFamily] = useState<Family | null>(null);
  const [type, setType] = useState<FabricType | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(() => remembered("stitchwork.fabricsPicked"));
  const [editing, setEditing] = useState<{ fabric?: Fabric; copyOf?: Fabric } | null>(null);
  const [deleting, setDeleting] = useState<Fabric | null>(null);
  const wide = useWide();
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadOwn = () => {
    void ownFabrics.list().then((list) => (list ? setOwn(list) : setFailed(true)));
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    if (!u) return;
    loadOwn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);

  const all = useMemo(() => [...FABRICS, ...(own ?? [])], [own]);
  const items = useMemo(() => all.map((f, i) => asItem(f, i)), [all]);
  const stashSets = useMemo(() => fabricFilters(stash.items, plan), [stash.items, plan]);
  // the stash only while stitching (SPEC §15.79)
  const stitching = useMode() === "stitch" && stash.level !== "none";
  const byStash = stitching ? stashFilter : null;
  // "Only mine" is designing's: stitching, one's own colours are simply in the stash (BACKLOG, dev preview)
  const ownOnly = onlyMine && !stitching;
  /** Shopping is stitching's (BACKLOG B61): designing, that view is the compact list. */
  const shownView: InventoryView = view === "shopping" && !stitching ? "compact" : view;
  const shopping = stitching && shownView === "shopping" && !!stash.items;
  const [wholeCatalogue, setWholeCatalogue] = useState(false);
  const wants = useWants();
  /** By fabric: the projects that lack a piece of it, pieces on the list, pieces on their way. */
  const shopBy = useMemo(() => {
    const by = new Map<string, { lacking: { project: string; name: string; w: number; h: number }[]; wanted: FabricWant[]; coming: FabricStash[] }>();
    const of = (ref: string) => by.get(ref) ?? (by.set(ref, { lacking: [], wanted: [], coming: [] }), by.get(ref)!);
    for (const x of plan?.toBuy.fabrics ?? []) if (x.need.ref) of(x.need.ref).lacking.push({ project: x.project, name: plan!.projects.find((p) => p.project.id === x.project)?.project.name ?? "", w: x.need.w, h: x.need.h });
    for (const w of wants.items?.values() ?? []) if (w.what === "fabric") of(w.ref).wanted.push(w);
    for (const i of stash.items?.values() ?? []) if (i.what === "fabric" && i.ordered) of(i.ref).coming.push(i);
    return by;
  }, [plan, wants.items, stash.items]);
  const keep = (i: FabricItem) => (!ownOnly || !!i.own) && (!byStash || stashSets[byStash].has(i.fabric.id)) && (!type || i.fabric.type === type) && (!count || i.fabric.count === count) && (!shopping || wholeCatalogue || shopBy.has(i.fabric.id));
  const kept = items.filter(keep);
  const quickOn = ownOnly || !!byStash;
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
  const counts = [...new Set(items.filter((i) => !type || i.fabric.type === type).map((i) => i.fabric.count))].sort((a, b) => a - b);
  const pickedItem = (picked ? items.find((i) => i.fabric.id === picked) : undefined) ?? shown[0] ?? null;
  const panelShown = !!pickedItem && (wide || sheetOpen);

  const show = (f: Fabric) => {
    setPicked(f.id);
    setSheetOpen(true);
    try {
      localStorage.setItem("stitchwork.fabricsPicked", f.id);
    } catch {}
  };
  const clearFilters = () => {
    setQuery("");
    setFamily(null);
    setArticle(null);
    setType(null);
    setCount(null);
    setOnlyMine(false);
    setStashFilter(null);
  };
  const save = async (fields: FabricFields) => {
    const f: Fabric = { ...fields, id: editing?.fabric?.id ?? newOwnFabricId(), checked: false, own: true };
    if (!(await ownFabrics.save(f))) return void showToast(tc("notSaved"));
    setOwn((list) => [...(list ?? []).filter((x) => x.id !== f.id), f]);
    setEditing(null);
    setMaker(f.maker);
    setArticle(null);
    setPicked(f.id);
  };
  const remove = async (f: Fabric) => {
    if (!(await ownFabrics.remove(f.id))) {
      showToast(tc("notSaved"));
      return false;
    }
    setOwn((list) => (list ?? []).filter((x) => x.id !== f.id));
    if (picked === f.id) setPicked(null);
  };
  const blank: FabricFields = { maker: maker ?? "", line: "", type: "aida", count: 14, material: "", code: "", colourName: "", look: null };
  const fieldsOf = (f: Fabric): FabricFields => ({ maker: f.maker, line: f.line, ...(f.article ? { article: f.article } : {}), type: f.type, count: f.count, material: f.material, code: f.code, colourName: f.colourName, look: f.look });

  if (!allowed) return null;
  return (
    <div className={cx(home.page, s.page)}>
      <main className={cx(home.main, s.main)}>
        <div className={s.layout}>
          <MaterialsNav
            testId="fabric-makers"
            quick={stitching ? [] : [
              { id: "only-mine", label: tt("onlyMine"), on: ownOnly, set: setOnlyMine, count: own?.length ?? "" },
            ]}
            stash={!stitching ? undefined : {
              title: ts("filtersTitle"),
              items: FABRIC_FILTERS.filter((f) => f === "in" || stash.level !== "none").map((f) => ({
                id: f === "in" ? "in-stash" : `stash-${f}`, label: ts(`filter_${f}`), on: stashFilter === f, set: (on: boolean) => setStashFilter(on ? f : null),
                count: stash.items ? stashSets[f].size : "…",
              })),
            }}
            brands={makers}
            brand={maker}
            onBrand={(m) => {
              if (m !== maker) setQuery("");
              setMaker(m);
              setArticle(null);
            }}
            seriesOf={articlesOf}
            series={inArticle}
            onSeries={setArticle}
            filtering={quickOn}
          />
          <section className={s.listSide}>
            <ListHead title={<>{maker ?? tt("allBrands")}{inArticle && <span className={s.subtitle}> · {inArticle}</span>}</>} count={shown.length} className={s.listHead}>
              <ButtonGroup mode="pressed" className={viewSwitchClass} label={tt("view")}>
                {VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => (
                  <GroupItem key={v} on={shownView === v} onClick={() => setView(v)} testId={`view-${v}`}>
                    {v === "shopping" && <Icon name="cart" size={13} className={s.viewIcon} />}
                    {tt(v === "compact" && stitching ? "view_manager" : `view_${v}`)}
                  </GroupItem>
                ))}
              </ButtonGroup>
              {stitching && <StashFileMenu kind={"fabric"} />}
              <Button variant="primary" onClick={() => setEditing({})} testId="fabric-add">{t("add")}</Button>
            </ListHead>
            <div className={s.tools} data-testid="fabric-filters">
              <SearchField size="md" label={tc("searchFor.fabrics")} title={t("search")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="fabric-search" />
              <div className={cx(s.families, family && s.picked)} role="group" aria-label={tt("families")}>
                {FAMILIES.map((f) => (
                  <button key={f} type="button" className={cx(s.family, family === f && s.on)} style={{ background: FAMILY_HEX[f] }} title={tt(`family_${f}`)} aria-label={tt(`family_${f}`)} aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)} />
                ))}
              </div>
              <span className={home.spacer} />
              <Select size="md" label={t("type")} value={type ?? ""} onChange={(v) => setType((v || null) as FabricType | null)} testId="fabric-type">
                <option value="">{t("allTypes")}</option>
                {FABRIC_TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}`)}</option>)}
              </Select>
              <Select size="md" label={t("count")} value={count ?? ""} onChange={(v) => setCount(v ? Number(v) : null)} testId="fabric-count-filter">
                <option value="">{t("allCounts")}</option>
                {counts.map((c) => <option key={c} value={c}>{t("ct", { n: c })}</option>)}
              </Select>
              <Select size="md" label={tt("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)}>
                {SORTS.map((o) => <option key={o} value={o}>{tt(`sort_${o}`)}</option>)}
              </Select>
            </div>
            {stitching && <LateOrders />}
            {stitching && stash.level === "use" && stash.items && (stashFilter === "in" || shownView === "compact") && <QuickPiece all={all} picked={pickedItem?.fabric ?? null} />}
            {shopping && <ShopBar whole={wholeCatalogue} onWhole={setWholeCatalogue} count={shopBy.size} />}
            <div className={s.scroll}>
              <AsyncView data={own} failed={failed} fallback={NONE_OWN} errorTitle={tt("unreachable")} retryLabel={tc("tryAgain")} onRetry={() => { setFailed(false); loadOwn(); }}
                skeleton={shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}>
                {() => (
                  <>
              {shopping && !wholeCatalogue && !shopBy.size && (
                <EmptyState testId="shop-empty" title={ts("shopNone")} hint={ts("shopNoneHint")}>
                  <div className={home.emptyButtons}>
                    <Button onClick={() => setWholeCatalogue(true)}>{ts("shopWhole")}</Button>
                  </div>
                </EmptyState>
              )}
              {(own || failed) && !shown.length && !(shopping && !wholeCatalogue && !shopBy.size) && (
                <EmptyState testId="list-empty"
                  title={ownOnly && own && !own.length ? t("emptyOwnTitle") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : tt("noMatch")}
                  hint={ownOnly && own && !own.length ? t("emptyOwn") : tt("noMatchHint")}>
                  <div className={home.emptyButtons}>
                    <Button onClick={clearFilters}>{tt("clearFilters")}</Button>
                  </div>
                </EmptyState>
              )}
              {(own || failed) && shown.length > 0 && <ThreadList
                items={shown}
                view={shownView === "shopping" ? "compact" : shownView}
                picked={pickedItem?.fabric.id ?? null}
                onPick={(i) => show(i.fabric)}
                onDuplicate={(i) => setEditing({ copyOf: i.fabric })}
                title={(i) => (maker ? `${i.entry.series} ${i.fabric.code}` : fabricTitle(i.fabric))}
                copy={(i) => fabricTitle(i.fabric)}
                swatchClass={(i) => (i.fabric.look ? undefined : UNKNOWN_SWATCH)}
                stash={stash.items ? (i) => stashShort(stashOf(stash.items, i.fabric.id)) : undefined}
                controls={shopping ? (i) => {
                  const b = shopBy.get(i.fabric.id);
                  return <FabricShopRow refId={i.fabric.id} label={fabricTitle(i.fabric)} lacking={b?.lacking ?? []} wanted={b?.wanted ?? []} coming={b?.coming ?? []} canEdit={stash.level === "use"} />;
                }
                  : stitching && stash.items ? (i) => <FabricStashControls refId={i.fabric.id} code={i.fabric.code} pieces={piecesByRef.get(i.fabric.id) ?? NONE} booked={plan?.pieces} missing={missing.get(i.fabric.id)} canEdit={stash.level === "use"} /> : undefined}
              />}
                  </>
                )}
              </AsyncView>
            </div>
          </section>
          {wide && !pickedItem && <EmptyPanel />}
          {panelShown && pickedItem && (
            <FabricPanel
              fabric={pickedItem.fabric}
              sheet={!wide}
              all={all}
              onPick={show}
              onClose={() => setSheetOpen(false)}
              onDuplicate={() => setEditing({ copyOf: pickedItem.fabric })}
              onEdit={pickedItem.fabric.own ? () => setEditing({ fabric: pickedItem.fabric }) : undefined}
              onDelete={pickedItem.fabric.own ? () => setDeleting(pickedItem.fabric) : undefined}
              extra={stitching ? <StashSection refId={pickedItem.fabric.id} kind="fabric" /> : <StashNote refId={pickedItem.fabric.id} kind="fabric" />}
            />
          )}
        </div>
      </main>
      <HomeFooter />

      {editing && (
        <FabricDialog
          key={editing.fabric?.id ?? editing.copyOf?.id ?? "new"}
          makers={[...new Set([...FABRIC_MAKERS, ...(own ?? []).map((f) => f.maker)])]}
          initial={editing.fabric ? fieldsOf(editing.fabric) : editing.copyOf ? fieldsOf(editing.copyOf) : blank}
          editing={!!editing.fabric}
          onSave={save}
          onDelete={editing.fabric ? () => {
            setDeleting(editing.fabric!);
            setEditing(null);
          } : undefined}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <Modal title={t("deleteTitle", { name: articleName(deleting) })} onClose={() => setDeleting(null)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: () => remove(deleting) }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </div>
  );
}
