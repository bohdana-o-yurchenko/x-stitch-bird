"use client";

import { useTranslations } from "next-intl";
import { QuickFilters, type QuickFilter } from "../common/QuickFilters";
import { Tree, type TreeNode } from "../kit";
import { listStyles } from "../common/materialsStyles";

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
      more: own ? {
        label: t("moreForBrand", { brand: b }), of: b, testId: "brand-more",
        items: [{ label: t("renameBrand", { brand: b }), icon: "edit", onClick: own.rename }, { label: t("deleteBrand", { brand: b }), icon: "trash", danger: true, onClick: own.remove }],
      } : undefined,
    };
  });
  nodes.unshift({ key: "\u0000all", label: all?.label ?? t("allBrands"), count: all?.count ?? brands.reduce((n, [, c]) => n + c, 0), current: !brand, onSelect: () => onBrand(null) });
  return (
    <Tree
      className={listStyles.brandList}
      label={t("brands")}
      testId={testId}
      nodes={nodes}
      filters={
        <>
          {/* across every brand: which colours the brands below hold */}
          {quick.length > 0 && <QuickFilters title={t("quickFilters")} items={quick} />}
          {stash && <QuickFilters title={stash.title} icon="spool" items={stash.items} testId="stash-filters" />}
        </>
      }
    />
  );
}
