"use client";

import { useFabricList } from "./useFabricList";
import { useFabricPanel } from "./useFabricPanel";
import { useOwnFabricEdits } from "./useOwnFabricEdits";

export { asItem, type FabricItem } from "./useFabricList";

/**
 * Fabrics without their layout (mobile plan 2.3): the list (`useFabricList`), the fabric looked at (`useFabricPanel`)
 * and the editing of one's own (`useOwnFabricEdits`), together. The laptop's page and the phone's screens both lay
 * this out.
 */
export function useFabricsPage() {
  const list = useFabricList();
  const panel = useFabricPanel(list);
  const edits = useOwnFabricEdits(list, panel);
  return { ...list, ...panel, ...edits };
}
