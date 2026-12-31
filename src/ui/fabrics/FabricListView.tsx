"use client";

import { useLocale, useTranslations } from "next-intl";
import { colourNameIn, fabricEntry, fabricTitle, type Fabric } from "@/core/fabrics/fabrics";
import type { FabricStash } from "@/core/stash/stash";
import { noFabricStock } from "@/core/stash/views";
import { frame } from "../common/pageFrame";
import { filterArt } from "../stash/filterArt";
import { FabricOrdering, ORDERING_PLACE } from "../stash/Ordering";
import { FabricStockRow as PlainRow } from "../stash/StockRow";
import { FabricStockRow } from "../stash/StockRows";
import { AsyncView, Button, Placeholder, Notice, unknownSwatchClass, Waiting } from "../kit";
import { listStyles } from "../common/materialsStyles";
import { ThreadList } from "../threads/ThreadList";
import type { RowAt } from "../threads/ThreadListView";
import type { FabricItem, FabricList } from "./useFabricList";

const NONE: FabricStash[] = [];
/** No fabrics of one's own (they couldn't be read): the catalogue still shows. */
const NONE_OWN: readonly Fabric[] = [];

/** The list itself, in its own scroll: the gallery, the rows (the stash's pieces among them) or the Ordering view. */
export function FabricListView({ list, picked, onPick, onDuplicate, onRetry }: {
  list: FabricList;
  /** The fabric the panel shows. */
  picked: string | null;
  onPick: (f: Fabric) => void;
  onDuplicate: (f: Fabric) => void;
  /** Reads one's own fabrics again. */
  onRetry: () => void;
}) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const tp = useTranslations("projectsPage");
  const ts = useTranslations("stash");
  const locale = useLocale();
  const { own, failed, shown, shownView, shopping, ownOnly, byPatterns, usedIds, usesFailed, retryUses, byStash, stash, stashSets, orderReady, noteFor, stocks, wants, reloadStash, maker, stashWords, stitching, dot, piecesByRef, plan, projectNames } = list;
  /** The Stash view waits for the stash: its rows are the stash's. */
  const stashed = stitching && shownView === "compact";
  /** A row's words: the maker only where the list has more than one; the colour's number and name under it. */
  const words = (f: Fabric, at: RowAt) => {
    const colour = f.colourName && f.colourName !== f.code ? `${f.code} ${colourNameIn(f, locale)}` : f.code;
    return {
      code: `${maker ? "" : `${f.maker} `}${f.line} ${f.count} ct`,
      name: [colour, f.discontinued ? t("discontinued") : ""].filter(Boolean).join(", "),
      hex: f.look ? fabricEntry(f).hex : undefined,
      mark: at.mark, on: at.on, onPick: at.onPick, data: at.data,
      copy: { ...at.copy, title: tp("copyCode", { code: fabricTitle(f) }) },
    };
  };
  const row = (i: FabricItem, _: number, at: RowAt) => {
    const f = i.fabric;
    // designing: the same rows without the pieces
    if (!stitching) return <PlainRow testId="stock-row" {...words(f, at)} pieces={[]} menu={[{ label: tt("duplicate"), icon: "duplicate", onClick: () => onDuplicate(f) }]} />;
    return <FabricStockRow {...words(f, at)} refId={f.id} label={fabricTitle(f)} note={noteFor(f.id)} pieces={piecesByRef.get(f.id) ?? NONE} stock={stocks.get(f.id) ?? noFabricStock()} booked={plan?.pieces} names={projectNames}
      wanted={[...(wants.items?.values() ?? [])].filter((w) => w.what === "fabric" && w.ref === f.id).map((w) => w.id)} canEdit={stash.level === "use"} />;
  };
  /** In my designs waits for the designs to be read. */
  const unknown = byPatterns && !usedIds;
  return (
    <div className={listStyles.scroll}>
      <AsyncView data={unknown ? null : own} failed={unknown ? usesFailed : failed} offline fallback={unknown ? undefined : NONE_OWN} errorTitle={tt(unknown ? "patternsUnread" : "unreachable")} retryLabel={tc("tryAgain")} onRetry={unknown ? retryUses : onRetry}
        size="md" waiting={<Waiting height={616} />}>
        {() => (
          <>
      {!shopping && (own || failed) && !shown.length && (
        <Placeholder art={ownOnly && own && !own.length ? "empty" : byStash && stash.items && !stashSets[byStash].size ? filterArt(byStash) : "noMatch"} testId="list-empty"
          title={ownOnly && own && !own.length ? t("emptyOwnTitle") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : tt("noMatch")}
          hint={ownOnly && own && !own.length ? t("emptyOwn") : tt("noMatchHint")}>
          <div className={frame.emptyButtons}>
            <Button testId="clear-filters" onClick={list.clearFilters}>{tt("clearFilters")}</Button>
          </div>
        </Placeholder>
      )}
      {shopping && (own || failed) && (orderReady
        ? <FabricOrdering items={shown.map((i) => ({ id: i.fabric.id, note: noteFor(i.fabric.id), code: fabricTitle(i.fabric), name: i.entry.name, hex: i.fabric.look ? i.entry.hex : null, label: fabricTitle(i.fabric) }))} stocks={stocks} wants={wants.items} canEdit={stash.level === "use"} />
        : <Waiting height={ORDERING_PLACE} />)}
      {!shopping && (own || failed) && shown.length > 0 && <AsyncView data={stashed ? stash.items : true} failed={stash.failed} offline onRetry={reloadStash}
        size="md" errorTitle={ts("unreachableTitle")} errorHint={ts("unreachableHint")} errorTestId="stash-failed" retryLabel={tc("tryAgain")} waiting={<Waiting height={784} />}>
        {() => (
          <>
            {stashed && stash.level === "read" && <Notice size="sm" testId="list-read-only">{ts("readOnly")}</Notice>}
            <ThreadList
              items={shown}
              view={shownView === "shopping" ? "compact" : shownView}
              picked={picked}
              onPick={(i) => onPick(i.fabric)}
              onDuplicate={(i) => onDuplicate(i.fabric)}
              title={(i) => (maker ? `${i.entry.series} ${i.fabric.code}` : fabricTitle(i.fabric))}
              tag={(i) => (i.fabric.discontinued ? t("discontinued") : null)}
              copy={(i) => fabricTitle(i.fabric)}
              swatchClass={(i) => (i.fabric.look ? undefined : unknownSwatchClass)}
              stash={stash.items ? (i) => stashWords(i.fabric.id) : undefined}
              dot={stitching && stash.items ? (i) => dot(i.fabric.id) : undefined}
              row={row}
            />
          </>
        )}
      </AsyncView>}
          </>
        )}
      </AsyncView>
    </div>
  );
}
