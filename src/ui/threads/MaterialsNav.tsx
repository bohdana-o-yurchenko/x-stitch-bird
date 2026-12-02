"use client";

import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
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
 * chosen — and All. Your own brands can be renamed or deleted (`tools`).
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
  return (
    <nav className={s.brandList} aria-label={t("brands")} data-testid={testId}>
      {/* across every brand: which colours the brands below hold */}
      {quick.length > 0 && (
        <div className={s.quick}>
          {quick.map((q) => (
            <label key={q.id} className={cx(s.switch, s.quickRow)} data-testid={q.id}>
              <input type="checkbox" checked={q.on} onChange={(e) => q.set(e.target.checked)} />
              <span>{q.label}</span>
              <small>{q.count}</small>
            </label>
          ))}
        </div>
      )}
      {stash && (
        <div className={cx(s.quick, s.quickGroup)} role="group" aria-label={stash.title} data-testid="stash-filters">
          <span className={s.quickTitle}>{stash.title}</span>
          {stash.items.map((q) => (
            <label key={q.id} className={cx(s.switch, s.quickRow, q.count === 0 && !q.on && s.quickEmpty)} data-testid={q.id}>
              <input type="checkbox" checked={q.on} onChange={(e) => q.set(e.target.checked)} />
              <span>{q.label}</span>
              <small>{q.count}</small>
            </label>
          ))}
        </div>
      )}
      {brands.filter(([b, n]) => !filtering || n > 0 || brand === b).map(([b, n]) => {
        const own = tools?.(b);
        const open = brand === b, list = seriesOf?.(b) ?? [];
        return (
          <div key={b} className={s.brandGroup}>
            <div className={cx(s.brandItem, open && !series && s.on)}>
              <button type="button" className={s.brandPick} onClick={() => onBrand(b)} aria-current={(open && !series) || undefined}>
                <span>{labelOf ? labelOf(b) : b}</span>
                <small>{n}</small>
              </button>
              {own && (
                <span className={s.brandTools}>
                  <button type="button" title={t("renameBrand", { brand: b })} aria-label={t("renameBrand", { brand: b })} onClick={own.rename}>✎</button>
                  <button type="button" title={t("deleteBrand", { brand: b })} aria-label={t("deleteBrand", { brand: b })} onClick={own.remove}>🗑</button>
                </span>
              )}
            </div>
            {list.length > 0 && (
              // always there, folded away unless its brand is chosen: opening and closing slide
              <div className={cx(s.fold, open && s.open)} inert={!open}>
                <div className={s.branches} role="group" aria-label={t("series")} data-testid={open ? "bead-series" : undefined}>
                  {list.map(([x, c]) => (
                    <button key={x} type="button" className={cx(s.brandItem, s.branch, open && series === x && s.on)} aria-current={(open && series === x) || undefined} onClick={() => onSeries(x)}>
                      <span>{x}</span>
                      <small>{c}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button type="button" className={cx(s.brandItem, !brand && s.on)} onClick={() => onBrand(null)} aria-current={!brand || undefined}>
        <span>{all?.label ?? t("allBrands")}</span>
        <small>{all?.count ?? brands.reduce((n, [, c]) => n + c, 0)}</small>
      </button>
    </nav>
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
