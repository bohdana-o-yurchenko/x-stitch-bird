"use client";

import { useColourPanel } from "./useColourPanel";
import { useInventoryList } from "./useInventoryList";
import { useOwnColourEdits } from "./useOwnColourEdits";

export type { Editing } from "./useInventoryList";

/**
 * Floss and Beads without their layout (mobile plan 2.3): the list (`useInventoryList`), the colour looked at
 * (`useColourPanel`) and the editing of one's own colours (`useOwnColourEdits`), together. The laptop's page and the
 * phone's screens both lay this out.
 */
export function useInventoryPage(kind: "thread" | "bead") {
  const list = useInventoryList(kind);
  const panel = useColourPanel(kind, list);
  const edits = useOwnColourEdits(kind, list, panel);
  return { ...list, ...panel, ...edits };
}
