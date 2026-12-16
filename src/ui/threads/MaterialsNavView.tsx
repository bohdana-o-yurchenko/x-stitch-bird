"use client";

import { useTranslations } from "next-intl";
import { Switch, Tree, TreeFilters, treeFilterClass, type TreeNode } from "../kit";
import s from "./threads.module.css";

/** A quick filter over every brand ("Only mine", "In my patterns", "My stash"). */
export interface QuickFilter {
  id: string;
  label: string;
  on: boolean;
  set: (on: boolean) => void;
  /** How many it holds; "" or "…" while unknown. */
  count: number | string;
}

/**
 * The left column of the Floss, Beads and Fabrics pages (SPEC §15.57): the quick filters, then the brands (makers)
 * with how many each holds — a brand's series (articles) as branches under it, folded away unless it's the one
 * chosen — with All on top. Your own brands can be renamed or deleted (`tools`).
 */
export function MaterialsNav({ quick, stash, brands, brand, onBrand, seriesOf, series, onSeries, filtering, tools, testId = "thread-brands", labelOf, all }: {
  quick: readonly QuickFilter[];
  /** My stash's filters (SPEC §15.78), one at a time, under their own heading. */
  stash?: { title: string; items: readonly QuickFilter[] };
  /** Brands and their counts, in order. */
  brands: readonly (readonly [string, number])[];
  brand: string | null;
  onBrand: (b: string | null) => void;
  /** A brand's series and their counts (none: no branches). */
  seriesOf?: (b: string) => readonly (readonly [string, number])[];
  series: string | null;
  onSeries: (x: string | null) => void;
  /** A quick filter is on: brands holding none are left out. */
  filtering: boolean;
  /** Rename / delete for a brand of one's own. */
  tools?: (b: string) => { rename: () => void; remove: () => void } | null;
  testId?: string;
  /** What a line says (its key otherwise) — the Shopping page's projects, by id. */
  labelOf?: (b: string) => string;
  /** The "all" line: its name and count (All brands, the sum, otherwise). */
  all?: { label: string; count: number };
}) {
  const t = useTranslations("threadsPage");
  const filter = (q: QuickFilter, faded = false) => (
    <Switch key={q.id} className={treeFilterClass(faded)} labelTestId={q.id} checked={q.on} onChange={q.set} count={q.count}>{q.label}</Switch>
  );
  const nodes: TreeNode[] = brands.filter(([b, n]) => !filtering || n > 0 || brand === b).map(([b, n]) => {
    const own = tools?.(b);
    const open = brand === b;
    return {
      key: b,
      label: labelOf ? labelOf(b) : b,
      count: n,
      current: open && !series,
      onSelect: () => onBrand(b),
      open,
      branchesLabel: t("series"),
      branchesTestId: "bead-series",
      branches: (seriesOf?.(b) ?? []).map(([x, c]) => ({ key: x, label: x, count: c, current: open && series === x, onSelect: () => onSeries(x) })),
      tools: own && (
        <>
          <button type="button" title={t("renameBrand", { brand: b })} aria-label={t("renameBrand", { brand: b })} onClick={own.rename}>✎</button>
          <button type="button" title={t("deleteBrand", { brand: b })} aria-label={t("deleteBrand", { brand: b })} onClick={own.remove}>🗑</button>
        </>
      ),
    };
  });
  nodes.unshift({ key: "\u0000all", label: all?.label ?? t("allBrands"), count: all?.count ?? brands.reduce((n, [, c]) => n + c, 0), current: !brand, onSelect: () => onBrand(null) });
  return (
    <Tree
      className={s.brandList}
      label={t("brands")}
      testId={testId}
      nodes={nodes}
      filters={
        <>
          {/* across every brand: which colours the brands below hold */}
          {quick.length > 0 && <TreeFilters>{quick.map((q) => filter(q))}</TreeFilters>}
          {stash && <TreeFilters title={stash.title} testId="stash-filters">{stash.items.map((q) => filter(q, q.count === 0 && !q.on))}</TreeFilters>}
        </>
      }
    />
  );
}

/** Counts of `key(item)` over the items, in first-seen order — a brand's series, a page's brands. */
export function countBy<T>(items: Iterable<T>, key: (i: T) => string | null): [string, number][] {
  const counts = new Map<string, number>();
  for (const i of items) {
    const k = key(i);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts];
}
