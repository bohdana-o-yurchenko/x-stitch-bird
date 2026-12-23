"use client";

import { ListHead, viewSwitchClass } from "../common/ListHead";
import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX } from "@/core/catalog/colourInfo";
import { fabricTitle, FABRIC_MAKERS, type Fabric } from "@/core/fabrics/fabrics";
import { cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { frame } from "../common/pageFrame";
import type { FabricStash } from "@/core/stash/stash";
import { FabricStockRow } from "../stash/StockRows";
import { noFabricStock } from "@/core/stash/views";
import { EmptyPanel } from "../threads/EmptyPanel";
import { EmptyState } from "../common/EmptyState";
import { MaterialsNav } from "../threads/MaterialsNav";
import { FabricProjects, StashNote, StashSection } from "../stash/StashSection";
import { FABRIC_FILTERS } from "@/core/stash/filters";
import { SORTS, VIEWS, type InventorySort } from "@/core/catalog/inventoryView";
import { LIST_SLIDES } from "../threads/listSlides";
import { ThreadList } from "../threads/ThreadList";
import { FabricDialog } from "./FabricDialog";
import { FabricPanel } from "./FabricPanel";
import { FabricOrdering, OrderingSkeleton } from "../stash/Ordering";
import { Icon } from "../common/Icon";

import { StashFileMenu } from "../stash/StashFile";
import type { FabricsPage } from "./useOwnFabricEdits";
import { AsyncView, Button, ButtonGroup, GroupItem, RowsSkeleton, SearchField, Select, TileGridSkeleton, unknownSwatchClass } from "../kit";
import { listStyles } from "../common/materialsStyles";

const NONE: FabricStash[] = [];

/**
 * Fabrics (SPEC §15.69), signed in: every maker's fabric in each of its colours, and your own — the same page as
 * Floss and Beads: makers on the left with their articles as branches, the list (gallery or compact) with search,
 * colour family, type and count, and the picked fabric's panel. Any fabric can be duplicated into one of your own.
 */
/** No fabrics of one's own (they couldn't be read): the catalogue still shows. */
const NONE_OWN: readonly Fabric[] = [];

export function FabricsAppView({ fab }: { fab: FabricsPage }) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const ts = useTranslations("stash");
  const { own, failed, setFailed, maker, setMaker, setArticle, setView, sort, setSort, query, setQuery, setOnlyMine, inPatterns, setInPatterns, usedCount, usedIds, patternOf, lib, stashFilter, setStashFilter, plan, stash, stashWords, noteFor, dot, piecesByRef, stocks, projectNames, wants, family, setFamily, editing, setEditing, wide, setSheetOpen, loadOwn, all, stashSets, stitching, byStash, ownOnly, shownView, shopping, orderReady, stashComing, quickOn, makers, articlesOf, inArticle, shown, pickedItem, panelShown, show, clearFilters, save, remove, fieldsOf, blank } = fab;
  return (
    <div className={cx(frame.page, listStyles.page)}>
      <main className={cx(frame.main, listStyles.main)}>
        <div className={listStyles.layout}>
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
          <section className={listStyles.listSide}>
            <ListHead title={<>{maker ?? tt("allBrands")}{inArticle && <span className={listStyles.subtitle}> · {inArticle}</span>}</>} count={shown.length} className={listStyles.listHead}>
              <ButtonGroup mode="pressed" className={viewSwitchClass} label={tt("view")}>
                {VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => (
                  <GroupItem key={v} on={shownView === v} onClick={() => setView(v)} testId={`view-${v}`}>
                    {v === "shopping" && <Icon name="cart" size={13} className={listStyles.viewIcon} />}
                    {tt(v === "compact" && stitching ? "view_manager" : `view_${v}`)}
                  </GroupItem>
                ))}
              </ButtonGroup>
              {stitching && <StashFileMenu kind={"fabric"} />}
              <Button variant="primary" onClick={() => setEditing({})} testId="fabric-add">{t("add")}</Button>
            </ListHead>
            <div className={listStyles.tools} data-testid="fabric-filters">
              <SearchField size="md" label={tc("searchFor.fabrics")} title={t("search")} className={listStyles.search} value={query} onChange={(v) => setQuery(v)} testId="fabric-search" />
              <div className={cx(listStyles.families, family && listStyles.picked)} role="group" aria-label={tt("families")}>
                {FAMILIES.map((f) => (
                  <button key={f} type="button" className={cx(listStyles.family, family === f && listStyles.on)} style={{ background: FAMILY_HEX[f] }} title={tt(`family_${f}`)} aria-label={tt(`family_${f}`)} aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)} />
                ))}
              </div>
              <span className={frame.spacer} />
              <Select size="md" label={tt("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)}>
                {SORTS.map((o) => <option key={o} value={o}>{tt(`sort_${o}`)}</option>)}
              </Select>
            </div>
            <div className={listStyles.scroll} style={LIST_SLIDES}>
              <AsyncView data={own} failed={failed} fallback={NONE_OWN} errorTitle={tt("unreachable")} retryLabel={tc("tryAgain")} onRetry={() => { setFailed(false); loadOwn(); }}
                skeleton={shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}>
                {() => (
                  <>
              {!shopping && (own || failed) && !shown.length && (
                <EmptyState testId="list-empty"
                  title={ownOnly && own && !own.length ? t("emptyOwnTitle") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : tt("noMatch")}
                  hint={ownOnly && own && !own.length ? t("emptyOwn") : tt("noMatchHint")}>
                  <div className={frame.emptyButtons}>
                    <Button onClick={clearFilters}>{tt("clearFilters")}</Button>
                  </div>
                </EmptyState>
              )}
              {shopping && (own || failed) && (orderReady
                ? <FabricOrdering items={shown.map((i) => ({ id: i.fabric.id, note: noteFor(i.fabric.id), code: fabricTitle(i.fabric), name: i.entry.name, hex: i.fabric.look ? i.entry.hex : null, label: fabricTitle(i.fabric) }))} stocks={stocks} wants={wants.items} canEdit={stash.level === "use"} />
                : <OrderingSkeleton />)}
              {stashComing && <RowsSkeleton rows={14} thumb={36} height={56} />}
              {!shopping && !stashComing && (own || failed) && shown.length > 0 && <ThreadList
                items={shown}
                view={shownView === "shopping" ? "compact" : shownView}
                picked={pickedItem?.fabric.id ?? null}
                onPick={(i) => show(i.fabric)}
                onDuplicate={(i) => setEditing({ copyOf: i.fabric })}
                title={(i) => (maker ? `${i.entry.series} ${i.fabric.code}` : fabricTitle(i.fabric))}
                tag={(i) => (i.fabric.discontinued ? t("discontinued") : null)}
                copy={(i) => fabricTitle(i.fabric)}
                swatchClass={(i) => (i.fabric.look ? undefined : unknownSwatchClass)}
                stash={stash.items ? (i) => stashWords(i.fabric.id) : undefined}
                dot={stitching && stash.items ? (i) => dot(i.fabric.id) : undefined}
                note={stitching && stash.items ? (i) => noteFor(i.fabric.id) : undefined}
                controls={stitching && stash.items ? (i) => <FabricStockRow refId={i.fabric.id} label={fabricTitle(i.fabric)} pieces={piecesByRef.get(i.fabric.id) ?? NONE} stock={stocks.get(i.fabric.id) ?? noFabricStock()} booked={plan?.pieces} names={projectNames}
                    wanted={[...(wants.items?.values() ?? [])].filter((w) => w.what === "fabric" && w.ref === i.fabric.id).map((w) => w.id)} canEdit={stash.level === "use"} /> : undefined}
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
              onDelete={pickedItem.fabric.own ? () => void remove(pickedItem.fabric) : undefined}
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
            void remove(editing.fabric!);
            setEditing(null);
          } : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
