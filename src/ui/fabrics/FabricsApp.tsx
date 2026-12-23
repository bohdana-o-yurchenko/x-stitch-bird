"use client";

import { cx } from "../common/widgets";
import { frame } from "../common/pageFrame";
import { HomeFooter } from "../home/HomeHeader";
import { listStyles } from "../common/materialsStyles";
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
  if (!list.allowed) return null;
  return (
    <div className={cx(frame.page, listStyles.page)}>
      <main className={cx(frame.main, listStyles.main)}>
        <div className={listStyles.layout}>
          <FabricFiltersSection list={list} />
          <section className={listStyles.listSide}>
            <FabricHeadSection list={list} edits={edits} />
            <FabricListSection list={list} panel={panel} edits={edits} />
          </section>
          <FabricPanelSection list={list} panel={panel} edits={edits} />
        </div>
      </main>
      <HomeFooter />
      <FabricDialogsSection list={list} edits={edits} />
    </div>
  );
}
