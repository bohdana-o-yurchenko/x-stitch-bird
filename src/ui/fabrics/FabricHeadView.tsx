"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX, type Family } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, type InventorySort, type InventoryView } from "@/core/catalog/inventoryView";
import { ListHead, viewSwitchClass } from "../common/ListHead";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { frame } from "../common/pageFrame";
import { listHelp } from "../help/help";
import { Button, ButtonGroup, GroupItem, SearchField, Select } from "../kit";
import { listStyles } from "../common/materialsStyles";

/** The list's head: what's listed and how many, the view, the stash's file, + New; under it the search, the families and the order. */
export function FabricHeadView({ maker, inArticle, count, stitching, shownView, setView, stashFile, onAdd, query, setQuery, family, setFamily, sort, setSort }: {
  maker: string | null;
  inArticle: string | null;
  count: number;
  stitching: boolean;
  shownView: InventoryView;
  setView: (v: InventoryView) => void;
  /** The stash out and in (stitching). */
  stashFile: ReactNode;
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
    <ListHead title={<>{maker ?? tt("allBrands")}{inArticle && <span className={listStyles.subtitle}> · {inArticle}</span>}</>} help={listHelp("fabric", shownView, stitching)} count={count} className={listStyles.listHead}>
      <ButtonGroup mode="pressed" className={viewSwitchClass} label={tt("view")}>
        {VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => (
          <GroupItem key={v} on={shownView === v} onClick={() => setView(v)} testId={`view-${v}`}>
            {v === "shopping" && <Icon name="cart" size={13} className={listStyles.viewIcon} />}
            {tt(v === "compact" && stitching ? "view_manager" : `view_${v}`)}
          </GroupItem>
        ))}
      </ButtonGroup>
      {stashFile}
      <Button variant="primary" onClick={onAdd} testId="fabric-add">{t("add")}</Button>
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
    </>
  );
}
