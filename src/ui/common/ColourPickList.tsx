"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Item } from "@/core/catalog/inventoryView";
import type { PickKind } from "@/core/catalog/pick";
import { Checkbox, Select } from "../kit";
import { SearchField } from "./SearchField";
import { MaterialsNav } from "../threads/MaterialsNavView";
import { ThreadList } from "../threads/ThreadList";
import { listStyles } from "./materialsStyles";
import { cx } from "./widgets";
import s from "./colourPickList.module.css";

interface ColourPickListProps<I extends Item<unknown>> {
  kind: PickKind;
  /** `filters`: a brand's select above the list (nearest first); `tree`: brands and series beside it. */
  layout: "filters" | "tree";
  /** Before the search. */
  tools?: ReactNode;
  /** Between the search and the filters (`filters` only). */
  header?: ReactNode;
  items: readonly I[];
  brands: [string, number][];
  brand: string | null;
  onBrand: (brand: string | null) => void;
  series: string | null;
  onSeries: (series: string | null) => void;
  seriesOf: (brand: string) => [string, number][];
  query: string;
  onQuery: (query: string) => void;
  /** Only what's in my stash, and how many colours that is (null: not read yet). */
  inStash: boolean;
  onInStash: (on: boolean) => void;
  stashCount: number | null;
  picked: string | null;
  onPick: (i: I) => void;
  /** A double click: picked and taken at once. */
  onOpen: (i: I) => void;
  /** A word at the end of a row (what of it is free). */
  rowNote?: (i: I) => string | null;
  /** Shown when nothing matches. */
  empty: ReactNode;
}

/** A floss or bead to choose from everything there is (SPEC §15.78): a search, its filters and the list. */
export function ColourPickList<I extends Item<unknown>>({ kind, layout, tools, header, items, brands, brand, onBrand, series, onSeries, seriesOf, query, onQuery, inStash, onInStash, stashCount, picked, onPick, onOpen, rowNote, empty }: ColourPickListProps<I>) {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const tt = useTranslations("threadsPage");
  const ts = useTranslations("stash");
  const list = items.length ? <ThreadList items={items} view="compact" picked={picked} onPick={onPick} onOpen={onOpen} stash={rowNote} /> : empty;
  return (
    <>
      <div className={s.head}>
        {tools}
        <SearchField label={tc(kind === "thread" ? "searchFor.floss" : "searchFor.beads")} title={tt(kind === "thread" ? "search" : "searchBeads")} className={listStyles.search} value={query} onChange={onQuery} testId="sub-search" />
      </div>
      {layout === "filters" ? (
        <>
          {header}
          <div className={s.filters}>
            <Select label={tt("allBrands")} value={brand ?? ""} onChange={(v) => onBrand(v || null)} testId="sub-brand"
              options={[{ value: "", label: tt("allBrands") }, ...brands.map(([b]) => ({ value: b, label: b }))]} />
            <Checkbox checked={inStash} onChange={onInStash} testId="sub-in-stash">{t("subOnlyMine")}</Checkbox>
            <small className={s.sorted}>{t("subSorted")}</small>
          </div>
          <section className={s.all} data-testid="sub-all">{list}</section>
        </>
      ) : (
        <div className={cx(listStyles.layout, s.browse)}>
          <MaterialsNav testId="sub-brands"
            quick={[{ id: "sub-in-stash", label: ts("filter_in"), on: inStash, set: onInStash, count: stashCount ?? "…" }]}
            brands={brands} brand={brand} onBrand={onBrand} seriesOf={seriesOf} series={series} onSeries={onSeries} filtering={inStash} />
          <section className={listStyles.listSide} data-testid="sub-all">{list}</section>
        </div>
      )}
    </>
  );
}
