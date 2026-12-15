"use client";

import { ListHead, viewSwitchClass } from "../common/ListHead";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { FAMILIES, FAMILY_HEX, seriesChoices, seriesOf } from "@/core/catalog/colourInfo";
import { type ColorEntry } from "@/core/color/colorEntry";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import type { CustomColor } from "@/core/pattern/types";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { EmptyPanel } from "./EmptyPanel";
import { EmptyState } from "../common/EmptyState";
import { StashControls } from "../stash/StashControls";
import { GoTo, ManagerRow } from "../stash/StashManager";
import { LateOrders } from "../stash/LateOrders";
import { StashFileMenu } from "../stash/StashFile";
import { needIn, ShopRow } from "../stash/ShopControls";
import { Icon } from "../common/Icon";
import { libraryColor } from "@/core/catalog/catalog";
import { wantUnitOf } from "@/core/stash/wants";
import { ColourPanel } from "./ColourPanel";
import { MaterialsNav } from "./MaterialsNav";
import { SORTS, VIEWS, type InventorySort } from "./inventoryView";
import { ThreadDialog } from "./ThreadDialog";
import { useInventoryPage } from "./useInventoryPage";
import { formSeries } from "./ThreadForm";
import { ThreadList } from "./ThreadList";
import { stashOf } from "@/editor/stash";
import { ColourProjects, StashNote, StashSection } from "../stash/StashSection";
import { STASH_FILTERS } from "../stash/stashFilters";
import s from "./threads.module.css";
import { AsyncView, Button, ButtonGroup, controlClass, fieldClass, GroupItem, Loading, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";
import { NAME } from "@/core/text/limits";

/** Built-in brands: your threads and beads can be added to them, but they can't be renamed or deleted. */
const BUILT_IN = new Set([...BUILT_IN_THREAD_BRANDS, ...Object.keys(BEAD_CATALOGUES)]);

/** One's own colours that couldn't be read: none — the catalogue still shows. */
const NONE_OWN: readonly CustomColor[] = [];
const NONE: StashItem[] = [];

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
  const { lib, allowed, threads, failed, setFailed, builtIn, brand, setView, sort, setSort, query, setQuery, setOnlyMine, inPatterns, setInPatterns, stashFilter, setStashFilter, plan, stash, stashShort, missing, stashByRef, family, setFamily, setSeries, uses, stashSets, stitching, byPatterns, ownOnly, shownView, manager, shopping, buyByRef, editing, setEditing, deleting, setDeleting, brandAction, setBrandAction, loadOwn, mine, brands, seriesOfBrand, branches, inSeries, shown, usedCount, pickedItem, pool, wide, patternOf, setSheetOpen, panelShown, show, pickBrand, clearFilters, ownOf, save, remove, renameBrand, deleteBrand, brandChoices, byStash } = useInventoryPage(kind);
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
                      else if (v !== "shopping" && stashFilter === "buy") setStashFilter(null);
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
