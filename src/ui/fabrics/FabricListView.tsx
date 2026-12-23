"use client";

import { useTranslations } from "next-intl";
import { fabricTitle, type Fabric } from "@/core/fabrics/fabrics";
import type { FabricStash } from "@/core/stash/stash";
import { noFabricStock } from "@/core/stash/views";
import { EmptyState } from "../common/EmptyState";
import { frame } from "../common/pageFrame";
import { FabricOrdering, OrderingSkeleton } from "../stash/Ordering";
import { FabricStockRow } from "../stash/StockRows";
import { AsyncView, Button, RowsSkeleton, TileGridSkeleton, unknownSwatchClass } from "../kit";
import { listStyles } from "../common/materialsStyles";
import { LIST_SLIDES } from "../threads/listSlides";
import { ThreadList } from "../threads/ThreadList";
import type { FabricList } from "./useFabricList";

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
  const ts = useTranslations("stash");
  const { own, failed, shown, shownView, shopping, ownOnly, byStash, stash, stashSets, orderReady, noteFor, stocks, wants, stashComing, maker, stashWords, stitching, dot, piecesByRef, plan, projectNames } = list;
  return (
    <div className={listStyles.scroll} style={LIST_SLIDES}>
      <AsyncView data={own} failed={failed} fallback={NONE_OWN} errorTitle={tt("unreachable")} retryLabel={tc("tryAgain")} onRetry={onRetry}
        skeleton={shownView === "gallery" ? <TileGridSkeleton min={130} count={24} /> : <RowsSkeleton rows={14} thumb={26} height={44} lines={1} />}>
        {() => (
          <>
      {!shopping && (own || failed) && !shown.length && (
        <EmptyState testId="list-empty"
          title={ownOnly && own && !own.length ? t("emptyOwnTitle") : byStash && stash.items && !stashSets[byStash].size ? ts(`filterNone_${byStash}`) : tt("noMatch")}
          hint={ownOnly && own && !own.length ? t("emptyOwn") : tt("noMatchHint")}>
          <div className={frame.emptyButtons}>
            <Button onClick={list.clearFilters}>{tt("clearFilters")}</Button>
          </div>
        </EmptyState>
      )}
      {shopping && (own || failed) && (orderReady
        ? <FabricOrdering items={shown.map((i) => ({ id: i.fabric.id, note: noteFor(i.fabric.id), code: fabricTitle(i.fabric), name: i.entry.name, hex: i.fabric.look ? i.entry.hex : null, label: fabricTitle(i.fabric) }))} stocks={stocks} wants={wants.items} canEdit={stash.level === "use"} />
        : <OrderingSkeleton />)}
      {stashComing && <RowsSkeleton rows={14} thumb={36} height={56} />}
      {!shopping && !stashComing && (own || failed) && shown.length > 0 && <ThreadList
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
        note={stitching && stash.items ? (i) => noteFor(i.fabric.id) : undefined}
        controls={stitching && stash.items ? (i) => <FabricStockRow refId={i.fabric.id} label={fabricTitle(i.fabric)} pieces={piecesByRef.get(i.fabric.id) ?? NONE} stock={stocks.get(i.fabric.id) ?? noFabricStock()} booked={plan?.pieces} names={projectNames}
            wanted={[...(wants.items?.values() ?? [])].filter((w) => w.what === "fabric" && w.ref === i.fabric.id).map((w) => w.id)} canEdit={stash.level === "use"} /> : undefined}
      />}
          </>
        )}
      </AsyncView>
    </div>
  );
}
