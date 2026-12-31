"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Family } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, type InventorySort, type InventoryView } from "@/core/catalog/inventoryView";
import { ListHead, viewSwitchClass } from "../common/ListHead";
import { HuePicker } from "../common/HuePicker";
import { listHelp } from "../help/help";
import { Button, Select, Tabs } from "../kit";
import { SearchField } from "../common/SearchField";
import { listStyles } from "../common/materialsStyles";
import { toolPlaces as s } from "../threads/MaterialsPage";

/** The list's head: what's listed and how many, the view, the stash's file, + New; under it the search, the families and the order. */
export function FabricHeadView({ maker, inArticle, count, stitching, shownView, setView, stashFile, filtersButton, onAdd, query, setQuery, family, setFamily, sort, setSort }: {
  maker: string | null;
  inArticle: string | null;
  count: number;
  stitching: boolean;
  shownView: InventoryView;
  setView: (v: InventoryView) => void;
  /** The stash out and in (stitching). */
  stashFile: ReactNode;
  /** The filters and makers, where the left panel isn't (under 920 px). */
  filtersButton: ReactNode;
  onAdd: () => void;
  query: string;
  setQuery: (v: string) => void;
  family: Family | null;
  setFamily: (f: Family | null) => void;
  sort: InventorySort;
  setSort: (v: InventorySort) => void;
}) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  return (
    <>
    <ListHead title={<>{maker ?? tt("allBrands")}{inArticle && <span className={listStyles.subtitle}> · {inArticle}</span>}</>} help={listHelp("fabric", shownView, stitching)} count={count} page className={listStyles.listHead}>
      <Tabs mode="pressed" className={viewSwitchClass} label={tt("view")} value={shownView} onChange={setView}
        options={VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => ({ value: v, label: tt(v === "compact" && stitching ? "view_manager" : `view_${v}`), testId: `view-${v}` }))} />
      {stashFile}
      <Button variant="primary" icon="plus" aria-label={t("add")} onClick={onAdd} testId="fabric-add"><span className={s.addWord}>{t("addWord")}</span></Button>
    </ListHead>
    <div className={s.tools} data-testid="fabric-filters">
      <SearchField label={tc("searchFor.fabrics")} title={t("search")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="fabric-search" />
      {filtersButton}
      <div className={s.hues}><HuePicker value={family} onPick={setFamily} /></div>
      <Select className={s.sort} testId="fabric-sort" label={tt("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)}>
        {SORTS.map((o) => <option key={o} value={o}>{tt(`sort_${o}`)}</option>)}
      </Select>
    </div>
    </>
  );
}
