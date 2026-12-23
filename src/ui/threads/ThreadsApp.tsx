"use client";

import { cx } from "../common/widgets";
import { frame } from "../common/pageFrame";
import { HomeFooter } from "../home/HomeHeader";
import { listStyles } from "../common/materialsStyles";
import { ColourDialogsSection } from "./ColourDialogsSection";
import { ColourPanelSection } from "./ColourPanelSection";
import { FiltersSection } from "./FiltersSection";
import { InventoryHeadSection } from "./InventoryHeadSection";
import { InventoryListSection } from "./InventoryListSection";
import { useColourPanel } from "./useColourPanel";
import { useInventoryList } from "./useInventoryList";
import { useOwnColourEdits } from "./useOwnColourEdits";

/**
 * Floss and Beads (SPEC §15.28, §15.57), signed in: the whole catalogue of every brand with your own colours among
 * them (a dot marks them; "Only mine" leaves just those) — searched, filtered by colour family (and for beads by
 * series), sorted. Any colour can be duplicated into one of your own; your own are changed or deleted. Picking one
 * shows its panel. Your own brands can be renamed or deleted. Here: the hooks, and the page's sections laid out.
 */
export default function ThreadsApp({ kind }: { kind: "thread" | "bead" }) {
  const list = useInventoryList(kind);
  const panel = useColourPanel(kind, list);
  const edits = useOwnColourEdits(kind, list, panel);
  // signed out there is only the editor (SPEC §15.39)
  if (!list.allowed) return null;
  return (
    <div className={cx(frame.page, listStyles.page)}>
      <main className={cx(frame.main, listStyles.main)}>
        <div className={listStyles.layout}>
          <FiltersSection list={list} edits={edits} />
          <section className={listStyles.listSide}>
            <InventoryHeadSection kind={kind} list={list} edits={edits} />
            <InventoryListSection kind={kind} list={list} panel={panel} edits={edits} />
          </section>
          <ColourPanelSection kind={kind} list={list} panel={panel} edits={edits} />
        </div>
      </main>
      <HomeFooter />
      <ColourDialogsSection list={list} edits={edits} />
    </div>
  );
}
