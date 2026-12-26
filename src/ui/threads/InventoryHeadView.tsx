"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX, type Family } from "@/core/catalog/colourInfo";
import { SORTS, VIEWS, type InventorySort, type InventoryView, type Item } from "@/core/catalog/inventoryView";
import { ListHead, viewSwitchClass } from "../common/ListHead";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { frame } from "../common/pageFrame";
import { listHelp } from "../help/help";
import { GoTo } from "../stash/StashManager";
import { Button, ButtonGroup, GroupItem, SearchField, Select } from "../kit";
import { listStyles } from "../common/materialsStyles";
import s from "./threads.module.css";

/** The list's head: what's listed and how many, the view, the stash's file, + New; under it the search, the families, the series and the order. */
export function InventoryHeadView({ kind, brand, inSeries, count, shown, stitching, shownView, setView, stashFile, onAdd, query, setQuery, family, setFamily, branches, setSeries, sort, setSort }: {
  kind: "thread" | "bead";
  brand: string | null;
  inSeries: string | null;
  count: number;
  /** What's listed, for Go to. */
  shown: readonly Item[];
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
  branches: [string, number][];
  setSeries: (v: string | null) => void;
  sort: InventorySort;
  setSort: (v: InventorySort) => void;
}) {
  const t = useTranslations("threadsPage");
  const tc = useTranslations("common");
  return (
    <>
      <ListHead title={<>{brand ?? t("allBrands")}{inSeries && <span className={listStyles.subtitle}> · {inSeries}</span>}</>} help={listHelp(kind, shownView, stitching)} count={count} className={listStyles.listHead}>
        {/* the Stash view: Go to a number, in the head's free room */}
        {stitching && shownView === "compact" && <GoTo kind={kind} shown={shown} />}
        <ButtonGroup mode="pressed" className={viewSwitchClass} label={t("view")}>
          {VIEWS.filter((v) => v !== "shopping" || stitching).map((v) => (
            <GroupItem key={v} on={shownView === v} onClick={() => setView(v)} testId={`view-${v}`}>
              {v === "shopping" && <Icon name="cart" size={13} className={listStyles.viewIcon} />}
              {t(v === "compact" && stitching ? "view_manager" : `view_${v}`)}
            </GroupItem>
          ))}
        </ButtonGroup>
        {stashFile}
        <Button variant="primary" onClick={onAdd}>{t(kind === "thread" ? "addThread" : "addBead")}</Button>
      </ListHead>
      <div className={listStyles.tools} data-testid="thread-filters">
        <SearchField size="md" label={tc(kind === "thread" ? "searchFor.floss" : "searchFor.beads")} title={t(kind === "thread" ? "search" : "searchBeads")} className={listStyles.search} value={query} onChange={(v) => setQuery(v)} testId="thread-search" />
        <div className={cx(listStyles.families, family && listStyles.picked)} role="group" aria-label={t("families")}>
          {FAMILIES.map((f) => (
            <button key={f} type="button" className={cx(listStyles.family, family === f && listStyles.on)} style={{ background: FAMILY_HEX[f] }} title={t(`family_${f}`)} aria-label={t(`family_${f}`)} aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)} data-family={f} />
          ))}
          {family && (
            <button type="button" className={s.familyName} onClick={() => setFamily(null)} title={t("clearFamily")}>
              {t(`family_${family}`)}
              <span aria-hidden>✕</span>
            </button>
          )}
        </div>
        <span className={frame.spacer} />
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
    </>
  );
}
