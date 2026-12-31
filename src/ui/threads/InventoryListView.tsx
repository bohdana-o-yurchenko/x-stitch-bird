"use client";

import { useTranslations } from "next-intl";
import type { Item } from "@/core/catalog/inventoryView";
import type { CustomColor } from "@/core/pattern/types";
import type { StashItem } from "@/core/stash/stash";
import { noStock } from "@/core/stash/views";
import { wantId } from "@/core/stash/wants";
import { frame } from "../common/pageFrame";
import { filterArt } from "../stash/filterArt";
import { ColourOrdering, ORDERING_PLACE } from "../stash/Ordering";
import { StockRow } from "../stash/StockRow";
import { ColourStockRow } from "../stash/StockRows";
import { AsyncView, Button, Notice, Placeholder, Waiting } from "../kit";
import { listStyles } from "../common/materialsStyles";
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
  const { threads, failed, shown, shownView, byPatterns, uses, usesFailed, retryUses, shopping, ownOnly, mine, usedCount, byStash, stash, stashSets, orderReady, noteFor, stocks, wants, stitching, stashWords, dot, manager, stashByRef, stashLines } = list;
  /** The Stash view waits for the stash: its rows are the stash's. */
  const stashed = stitching && shownView === "compact";
  /** In my designs waits for the designs to be read. */
  const unknown = byPatterns && !uses;
  return (
      <div className={listStyles.scroll} data-testid="thread-scroll">
      {/* one's own colours, then the list: the list's place while they come (and while the patterns are read) */}
      <AsyncView data={unknown ? null : threads} failed={unknown ? usesFailed : failed} offline fallback={unknown ? undefined : NONE_OWN}
        errorTitle={t(unknown ? "patternsUnread" : "unreachable")} retryLabel={tc("tryAgain")} onRetry={unknown ? retryUses : onRetry}
        size="md" waiting={<Waiting height={616} label={byPatterns && threads ? t("readingPatterns") : undefined} />}>
        {() => (
          <>
      {!shopping && (threads || failed) && !shown.length && !unknown && (
        <Placeholder art={ownOnly && threads && !mine.length ? "empty" : byPatterns && !usedCount ? "empty" : byStash && stash.items && !stashSets[byStash].size ? filterArt(byStash) : "noMatch"} testId="list-empty"
          title={ownOnly && threads && !mine.length ? t("emptyTitle") : byPatterns && !usedCount ? t("noneInPatterns") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : t("noMatch")}
          hint={ownOnly && threads && !mine.length ? t(kind === "thread" ? "empty" : "emptyBeads") : t("noMatchHint")}>
          <div className={frame.emptyButtons}>
            <Button testId="clear-filters" onClick={list.clearFilters}>{t("clearFilters")}</Button>
          </div>
        </Placeholder>
      )}
      {/* a first visit: the list waits for your own colours, so it doesn't reorder when they come */}
      {shopping && (threads || failed) && (orderReady
        ? <ColourOrdering kind={kind} items={shown.map((i) => ({ id: i.entry.id, note: noteFor(i.entry.id), code: i.entry.code, name: i.entry.name, hex: i.entry.hex, round: i.entry.kind === "bead", label: `${i.entry.brand} ${i.entry.code}` }))} stocks={stocks} wants={wants.items} canEdit={stash.level === "use"} />
        : <Waiting height={ORDERING_PLACE} />)}
      {!shopping && (threads || failed) && shown.length > 0 && <AsyncView data={stashed ? stash.items : true} failed={stash.failed} offline onRetry={list.reloadStash}
        size="md" errorTitle={ts("unreachableTitle")} errorHint={ts("unreachableHint")} errorTestId="stash-failed" retryLabel={tc("tryAgain")} waiting={<Waiting height={784} />}>
        {() => (
          <>
            {manager && stash.level === "read" && <Notice size="sm" testId="list-read-only">{ts("readOnly")}</Notice>}
            <ThreadList items={shown} view={shownView === "shopping" ? "compact" : shownView} picked={picked} onPick={onPick} onDuplicate={onDuplicate}
              stash={stash.items ? (i) => stashWords(i.entry.id) : undefined}
              dot={stitching && stash.items ? (i) => dot(i.entry.id) : undefined}
              lines={stashLines}
              row={manager ? (i, line, at) => <ColourStockRow {...at} line={line} entry={i.entry} kind={kind} note={noteFor(i.entry.id)} items={stashByRef.get(i.entry.id) ?? NONE} stock={stocks.get(i.entry.id) ?? noStock()} want={wants.items?.get(wantId(i.entry.id))} canEdit={stash.level === "use"} />
                // designing: the same rows without an amount and the stash
                : !stitching ? (i, _, at) => <StockRow {...at} hex={i.entry.hex} round={i.entry.kind === "bead"} menu={[{ label: t("duplicate"), testId: "stock-duplicate", icon: "duplicate", onClick: () => onDuplicate(i) }]} />
                : undefined} />
          </>
        )}
      </AsyncView>}
          </>
        )}
      </AsyncView>
      </div>
  );
}
