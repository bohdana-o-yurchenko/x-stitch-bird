"use client";

import { useTranslations } from "next-intl";
import { MaterialsPage } from "../threads/MaterialsPage";
import { FabricDialogsSection } from "./FabricDialogsSection";
import { FabricFiltersSection } from "./FabricFiltersSection";
import { FabricHeadSection } from "./FabricHeadSection";
import { FabricListSection } from "./FabricListSection";
import { FabricPanelSection } from "./FabricPanelSection";
import { useFabricList } from "./useFabricList";
import { useFabricPanel } from "./useFabricPanel";
import { useOwnFabricEdits } from "./useOwnFabricEdits";

/**
 * Fabrics (SPEC §15.69), signed in: every maker's fabric in each of its colours, and your own — the same page as
 * Floss and Beads: makers on the left with their articles as branches, the list (gallery or compact) with search,
 * colour family, type and count, and the picked fabric's panel. Any fabric can be duplicated into one of your own.
 * Here: the hooks, and the page's sections laid out.
 */
export default function FabricsApp() {
  const list = useFabricList();
  const panel = useFabricPanel(list);
  const edits = useOwnFabricEdits(list, panel);
  const tt = useTranslations("threadsPage");
  if (!list.allowed) return null;
  const filters = <FabricFiltersSection list={list} />;
  return (
    <>
      <MaterialsPage filters={filters} label={tt("brands")} panel={<FabricPanelSection list={list} panel={panel} edits={edits} />}>
        <FabricHeadSection list={list} edits={edits} filters={filters} />
        <FabricListSection list={list} panel={panel} edits={edits} />
      </MaterialsPage>
      <FabricDialogsSection list={list} edits={edits} />
    </>
  );
}
