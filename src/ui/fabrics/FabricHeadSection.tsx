"use client";

import { useTranslations } from "next-intl";
import { StashFileSection } from "../stash/StashFileSection";
import { FiltersButton } from "../threads/MaterialsPage";
import { FabricHeadView } from "./FabricHeadView";
import type { FabricList } from "./useFabricList";
import type { FabricEdits } from "./useOwnFabricEdits";

/** The head of the fabrics list. */
/** `filters`: the left panel's, for a window too narrow for it. */
export function FabricHeadSection({ list, edits, filters }: { list: FabricList; edits: FabricEdits; filters: React.ReactNode }) {
  const t = useTranslations("threadsPage");
  const { maker, inArticle, shown, stitching, shownView, setView, query, setQuery, family, setFamily, sort, setSort } = list;
  return <FabricHeadView maker={maker} inArticle={inArticle} count={shown.length} stitching={stitching} shownView={shownView} setView={setView}
    stashFile={stitching && <StashFileSection kind="fabric" />}
    filtersButton={<FiltersButton label={t("quickFilters")} chosen={maker}>{filters}</FiltersButton>} onAdd={() => edits.setEditing({})}
    query={query} setQuery={setQuery} family={family} setFamily={setFamily} sort={sort} setSort={setSort} />;
}
