"use client";

import { ListHead, viewSwitchClass } from "../common/ListHead";
import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX } from "@/core/catalog/colourInfo";
import { articleName, fabricTitle, FABRIC_MAKERS, type Fabric } from "@/core/fabrics/fabrics";
import { Modal, cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import type { FabricStash } from "@/core/stash/stash";
import { FabricStashControls } from "../stash/StashControls";
import { EmptyPanel } from "../threads/EmptyPanel";
import { EmptyState } from "../common/EmptyState";
import { MaterialsNav } from "../threads/MaterialsNav";
import { stashOf } from "@/editor/stash";
import { FabricProjects, StashNote, StashSection } from "../stash/StashSection";
import { FABRIC_FILTERS } from "../stash/stashFilters";
import { SORTS, VIEWS, type InventorySort } from "../threads/inventoryView";
import { ThreadList, UNKNOWN_SWATCH } from "../threads/ThreadList";
import s from "../threads/threads.module.css";
import { FabricDialog } from "./FabricDialog";
import { FabricPanel } from "./FabricPanel";
import { FabricShopRow } from "../stash/ShopControls";
import { Icon } from "../common/Icon";

import { LateOrders } from "../stash/LateOrders";
import { StashFileMenu } from "../stash/StashFile";
import { useFabricsPage } from "./useFabricsPage";
import { AsyncView, Button, ButtonGroup, GroupItem, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";

const NONE: FabricStash[] = [];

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
  const ts = useTranslations("stash");
  const { allowed, own, failed, setFailed, maker, setMaker, setArticle, setView, sort, setSort, query, setQuery, setOnlyMine, inPatterns, setInPatterns, usedCount, usedIds, patternOf, lib, stashFilter, setStashFilter, plan, stash, stashShort, missing, piecesByRef, family, setFamily, editing, setEditing, deleting, setDeleting, wide, setSheetOpen, loadOwn, all, stashSets, stitching, byStash, ownOnly, shownView, shopping, shopBy, quickOn, makers, articlesOf, inArticle, shown, pickedItem, panelShown, show, clearFilters, save, remove, fieldsOf, blank } = useFabricsPage();
  if (!allowed) return null;
  return (
    <div className={cx(home.page, s.page)}>
      <main className={cx(home.main, s.main)}>
        <div className={s.layout}>
          <MaterialsNav
            testId="fabric-makers"
            quick={stitching ? [] : [
              { id: "only-mine", label: tt("onlyMine"), on: ownOnly, set: setOnlyMine, count: own?.length ?? "" },
              { id: "in-patterns", label: tt("inMyPatterns"), on: inPatterns, set: setInPatterns, count: usedCount ?? (inPatterns ? "…" : "") },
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
                  <GroupItem key={v} on={shownView === v} onClick={() => {
                    setView(v);
                    if (v === "shopping" && !stashFilter) setStashFilter("buy");
                    else if (v !== "shopping" && stashFilter === "buy") setStashFilter(null);
                  }} testId={`view-${v}`}>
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
              <Select size="md" label={tt("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)}>
                {SORTS.map((o) => <option key={o} value={o}>{tt(`sort_${o}`)}</option>)}
              </Select>
            </div>
            {stitching && <LateOrders />}
            <div className={s.scroll}>
              <AsyncView data={own} failed={failed} fallback={NONE_OWN} errorTitle={tt("unreachable")} retryLabel={tc("tryAgain")} onRetry={() => { setFailed(false); loadOwn(); }}
                skeleton={shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}>
                {() => (
                  <>
              {(own || failed) && !shown.length && (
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
                tag={(i) => (i.fabric.discontinued ? t("discontinued") : null)}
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
              uses={usedIds}
              preview={lib.previewUrl}
              projects={stitching ? <FabricProjects refId={pickedItem.fabric.id} lib={lib} patternOf={patternOf} /> : undefined}
              onPick={show}
              onClose={() => setSheetOpen(false)}
              onDuplicate={() => setEditing({ copyOf: pickedItem.fabric })}
              onEdit={pickedItem.fabric.own ? () => setEditing({ fabric: pickedItem.fabric }) : undefined}
              onDelete={pickedItem.fabric.own ? () => setDeleting(pickedItem.fabric) : undefined}
              extra={stitching ? <StashSection refId={pickedItem.fabric.id} kind="fabric" label={fabricTitle(pickedItem.fabric)} /> : <StashNote refId={pickedItem.fabric.id} kind="fabric" />}
            />
          )}
        </div>
      </main>
      <HomeFooter />

      {editing && (
        <FabricDialog
          key={editing.fabric?.id ?? editing.copyOf?.id ?? "new"}
          makers={[...new Set([...FABRIC_MAKERS, ...(own ?? []).map((f) => f.maker)])]}
          fabrics={all}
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
