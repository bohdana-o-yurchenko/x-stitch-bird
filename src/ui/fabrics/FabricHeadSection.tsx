"use client";

import { StashFileSection } from "../stash/StashFileSection";
import { FabricHeadView } from "./FabricHeadView";
import type { FabricList } from "./useFabricList";
import type { FabricEdits } from "./useOwnFabricEdits";

/** The head of the fabrics list. */
export function FabricHeadSection({ list, edits }: { list: FabricList; edits: FabricEdits }) {
  const { maker, inArticle, shown, stitching, shownView, setView, query, setQuery, family, setFamily, sort, setSort } = list;
  return <FabricHeadView maker={maker} inArticle={inArticle} count={shown.length} stitching={stitching} shownView={shownView} setView={setView}
    stashFile={stitching && <StashFileSection kind="fabric" />} onAdd={() => edits.setEditing({})}
    query={query} setQuery={setQuery} family={family} setFamily={setFamily} sort={sort} setSort={setSort} />;
}
