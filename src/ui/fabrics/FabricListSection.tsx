"use client";

import { FabricListView } from "./FabricListView";
import type { FabricList } from "./useFabricList";
import type { FabricPanelState } from "./useFabricPanel";
import type { FabricEdits } from "./useOwnFabricEdits";

/** The fabrics list: picking one shows its panel, ⧉ starts one of one's own from it. */
export function FabricListSection({ list, panel, edits }: { list: FabricList; panel: FabricPanelState; edits: FabricEdits }) {
  return <FabricListView list={list} picked={panel.pickedItem?.fabric.id ?? null} onPick={panel.show} onDuplicate={(f) => edits.setEditing({ copyOf: f })}
    onRetry={() => { list.setFailed(false); list.loadOwn(); }} />;
}
