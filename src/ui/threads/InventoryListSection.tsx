"use client";

import { InventoryListView } from "./InventoryListView";
import type { ColourPanelState } from "./useColourPanel";
import type { InventoryList } from "./useInventoryList";
import { asCustom, type InventoryEdits } from "./useOwnColourEdits";

/** The Floss or Beads list: picking a colour shows its panel, ⧉ starts one of one's own from it. */
export function InventoryListSection({ kind, list, panel, edits }: { kind: "thread" | "bead"; list: InventoryList; panel: ColourPanelState; edits: InventoryEdits }) {
  return <InventoryListView kind={kind} list={list} picked={panel.pickedItem?.entry.id ?? null} onPick={(i) => panel.show(i.entry)}
    onDuplicate={(i) => edits.setEditing({ kind, copyOf: edits.ownOf(i.own) ?? asCustom(i.entry) })}
    onRetry={() => { list.setFailed(false); list.loadOwn(); }} />;
}
