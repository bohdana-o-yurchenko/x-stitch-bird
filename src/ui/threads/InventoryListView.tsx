"use client";

import { useTranslations } from "next-intl";
import type { Item } from "@/core/catalog/inventoryView";
import type { CustomColor } from "@/core/pattern/types";
import type { StashItem } from "@/core/stash/stash";
import { noStock } from "@/core/stash/views";
import { wantId } from "@/core/stash/wants";
import { EmptyState } from "../common/EmptyState";
import { frame } from "../common/pageFrame";
import { ColourOrdering, OrderingSkeleton } from "../stash/Ordering";
import { ColourStockRow } from "../stash/StockRows";
import { AsyncView, Button, Loading, RowsSkeleton, TileGridSkeleton } from "../kit";
import { listStyles } from "../common/materialsStyles";
import { LIST_SLIDES } from "./listSlides";
import { ThreadList } from "./ThreadList";
import type { InventoryList } from "./useInventoryList";

/** One's own colours that couldn't be read: none — the catalogue still shows. */
const NONE_OWN: readonly CustomColor[] = [];
const NONE: StashItem[] = [];

/** The list itself, in its own scroll: the gallery, the rows (the stash's among them) or the Ordering view. */
export function InventoryListView({ kind, list, picked, onPick, onDuplicate, onRetry }: {
  kind: "thread" | "bead";
  list: InventoryList;
  /** The colour the panel shows. */
  picked: string | null;
  onPick: (i: Item) => void;
  onDuplicate: (i: Item) => void;
  /** Reads one's own colours again. */
  onRetry: () => void;
}) {
  const t = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const ts = useTranslations("stash");
  const { threads, failed, shown, shownView, byPatterns, uses, shopping, ownOnly, mine, usedCount, byStash, stash, stashSets, orderReady, noteFor, stocks, wants, stashComing, stitching, stashWords, dot, manager, stashByRef } = list;
  return (
      <div className={listStyles.scroll} style={LIST_SLIDES} data-testid="thread-scroll">
      {/* one's own colours, then the list: the list's place while they come (and while the patterns are read) */}
      <AsyncView data={byPatterns && !uses ? null : threads} failed={failed && !(byPatterns && !uses)} fallback={NONE_OWN}
        errorTitle={t("unreachable")} retryLabel={tc("tryAgain")} onRetry={onRetry}
        skeleton={<>{byPatterns && threads && <Loading>{t("readingPatterns")}</Loading>}{shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}</>}>
        {() => (
          <>
      {!shopping && (threads || failed) && !shown.length && !(byPatterns && !uses) && (
        <EmptyState testId="list-empty"
          title={ownOnly && threads && !mine.length ? t("emptyTitle") : byPatterns && !usedCount ? t("noneInPatterns") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : t("noMatch")}
          hint={ownOnly && threads && !mine.length ? t(kind === "thread" ? "empty" : "emptyBeads") : t("noMatchHint")}>
          <div className={frame.emptyButtons}>
            <Button onClick={list.clearFilters}>{t("clearFilters")}</Button>
          </div>
        </EmptyState>
      )}
      {/* a first visit: the list waits for your own colours, so it doesn't reorder when they come */}
      {shopping && (threads || failed) && (orderReady
        ? <ColourOrdering kind={kind} items={shown.map((i) => ({ id: i.entry.id, note: noteFor(i.entry.id), code: i.entry.code, name: i.entry.name, hex: i.entry.hex, round: i.entry.kind === "bead", label: `${i.entry.brand} ${i.entry.code}` }))} stocks={stocks} wants={wants.items} canEdit={stash.level === "use"} />
        : <OrderingSkeleton />)}
      {stashComing && <RowsSkeleton rows={14} thumb={36} height={56} />}
      {!shopping && !stashComing && (threads || failed) && shown.length > 0 && <ThreadList items={shown} view={shownView === "shopping" ? "compact" : shownView} picked={picked} onPick={onPick} onDuplicate={onDuplicate}
        stash={stash.items ? (i) => stashWords(i.entry.id) : undefined}
        dot={stitching && stash.items ? (i) => dot(i.entry.id) : undefined}
        note={manager ? (i) => noteFor(i.entry.id) : undefined}
        controls={manager ? (i) => <ColourStockRow entry={i.entry} kind={kind} items={stashByRef.get(i.entry.id) ?? NONE} stock={stocks.get(i.entry.id) ?? noStock()} want={wants.items?.get(wantId(i.entry.id))} canEdit={stash.level === "use"} /> : undefined} />}
          </>
        )}
      </AsyncView>
      </div>
  );
}
