"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Family } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, type InventorySort, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import { ListHead, viewSwitchClass } from "../common/ListHead";
import { HuePicker } from "../common/HuePicker";
import { listHelp } from "../help/help";
import { GoTo } from "../stash/StashManager";
import { Button, Select, Tabs } from "../kit";
import { SearchField } from "../common/SearchField";
import { listStyles } from "../common/materialsStyles";
import t_ from "./threads.module.css";
import s from "./materialsPage.module.css";

/** The list's head: what's listed and how many, the view, the page's ⋯, + New; under it the search, Go to, the families, the series and the order. */
export function InventoryHeadView({ kind, brand, inSeries, count, shown, stitching, shownView, setView, menu, filtersButton, onAdd, query, setQuery, family, setFamily, branches, setSeries, sort, setSort }: {
  kind: "thread" | "bead";
  brand: string | null;
  inSeries: string | null;
  count: number;
  /** What's listed, for Go to. */
  shown: readonly Item[];
  stitching: boolean;
  shownView: InventoryView;
  setView: (v: InventoryView) => void;
  /** The page's ⋯: the stash out and in (stitching), an own brand's rename and delete. */
  menu: ReactNode;
  /** The filters and brands, where the left panel isn't (under 920 px). */
  filtersButton: ReactNode;
  onAdd: () => void;
  query: string;
  setQuery: (v: string) => void;
  family: Family | null;
  setFamily: (f: Family | null) => void;
  branches: [string, number][];
  setSeries: (v: string | null) => void;
  sort: InventorySort;
  setSort: (v: InventorySort) => void;
}) {
  const t = useTranslations("threadsPage");
  const tc = useTranslations("common");
  return (
    <>
      <ListHead title={<>{brand ?? t("allBrands")}{inSeries && <span className={listStyles.subtitle}> · {inSeries}</span>}</>} help={listHelp(kind, shownView, stitching)} count={count} page className={listStyles.listHead}>
        <Tabs mode="pressed" className={viewSwitchClass} label={t("view")} value={shownView} onChange={setView}
          options={VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => ({ value: v, label: t(v === "compact" && stitching ? "view_manager" : `view_${v}`), testId: `view-${v}` }))} />
        {menu}
        <Button variant="primary" icon="plus" testId="colour-add" aria-label={t(kind === "thread" ? "addThread" : "addBead")} onClick={onAdd}><span className={s.addWord}>{t(kind === "thread" ? "addThreadWord" : "addBeadWord")}</span></Button>
      </ListHead>
      <div className={s.tools} data-testid="thread-filters">
        <SearchField label={tc(kind === "thread" ? "searchFor.floss" : "searchFor.beads")} title={t(kind === "thread" ? "search" : "searchBeads")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="thread-search" />
        {filtersButton}
        {/* the Stash view: Go to a number */}
        {stitching && shownView === "compact" && <GoTo kind={kind} shown={shown} />}
        <div className={s.hues}><HuePicker value={family} onPick={setFamily} /></div>
        {/* on a phone the series aren't a branch of the brands: a choice here */}
        {branches.length > 0 && (
          <Select className={t_.seriesSelect} testId="colour-series" label={t("series")} value={inSeries ?? ""} onChange={(v) => setSeries(v || null)}>
            <option value="">{t("allSeries")}</option>
            {branches.map(([x, c]) => <option key={x} value={x}>{`${x} (${c})`}</option>)}
          </Select>
        )}
        <Select className={s.sort} label={t("sort")} value={sort} onChange={(v) => setSort(v as InventorySort)} testId="thread-sort">
          {SORTS.map((o) => <option key={o} value={o}>{t(`sort_${o}`)}</option>)}
        </Select>
      </div>
    </>
  );
}
