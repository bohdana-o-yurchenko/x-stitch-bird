"use client";

import { FabricToBuyView } from "./ShopControlsView";
import { useFabricToBuy } from "./useShopControls";

/*
 * Buying outside the Ordering view (BACKLOG B61): a fabric's panel, a project's things to get. The
 * logic is in `useShopControls.ts`, the looks in `ShopControlsView.tsx`; these are the connected parts the pages use.
 */

export { GetButtonsView as GetButtons } from "./ShopControlsView";

/**
 * A fabric to order: a size (the cut a project needs, else the usual ones), then Ordered — or on the list.
 * `forProject`: the piece becomes that project's.
 */
export function FabricToBuy({ refId, label, size: first, forProject, canEdit, list = true }: { refId: string; label: string; size?: string; forProject?: string; canEdit: boolean; list?: boolean }) {
  const f = useFabricToBuy(refId, label, first, forProject);
  if (!canEdit) return null;
  return <FabricToBuyView choices={f.choices} size={f.size} onSize={f.setSize} list={list} onList={f.list} onOrder={f.order} />;
}
