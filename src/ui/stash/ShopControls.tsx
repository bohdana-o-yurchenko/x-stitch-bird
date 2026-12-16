"use client";

import { WANT_STEP } from "@/core/stash/wants";
import { FabricToBuyView, GetButtonsView, StepperView, ToBuyReadOnlyView } from "./ShopControlsView";
import { useFabricToBuy, useToBuy } from "./useShopControls";

/*
 * Buying outside the Ordering view (BACKLOG B61): a project's lists and a fabric's panel. The
 * logic is in `useShopControls.ts`, the looks in `ShopControlsView.tsx`; these are the connected parts the pages use.
 */

export { GetButtonsView as GetButtons } from "./ShopControlsView";

/** The amount to buy of a colour: − [n] + unit (read-only: the amount). Changing it puts it on the shopping list. */
export function ToBuyStepper({ refId, kind, need, canEdit, bare }: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean; bare?: boolean }) {
  const b = useToBuy(refId, kind, need);
  if (!canEdit) return <ToBuyReadOnlyView n={b.n} unit={b.unit} />;
  return <StepperView n={b.n} unit={b.unit} step={WANT_STEP[b.unit]} label={b.label} disabled={false} onChange={b.change} bare={bare} />;
}

/**
 * Bought / Ordered for a colour, the amount the stepper shows. `forProject`: from that project's list — what it lacked
 * is pinned to it. `onGot`: told when it's done.
 */
export function ToBuyButtons({ refId, kind, need, forProject, onGot, orderOnly }: { refId: string; kind: "thread" | "bead"; need: number; forProject?: { id: string; short: number }; onGot?: (how: "buy" | "order", ok: boolean) => void; orderOnly?: boolean }) {
  const b = useToBuy(refId, kind, need);
  const get = (how: "buy" | "order") => void b.get(how, forProject).then((ok) => onGot?.(how, ok));
  return <GetButtonsView onBuy={orderOnly ? undefined : () => get("buy")} onOrder={() => get("order")} disabled={b.n <= 0} />;
}

/**
 * A fabric to order: a size (the cut a project needs, else the usual ones), then Ordered — or on the list.
 * `forProject`: the piece becomes that project's.
 */
export function FabricToBuy({ refId, label, size: first, forProject, canEdit, list = true }: { refId: string; label: string; size?: string; forProject?: string; canEdit: boolean; list?: boolean }) {
  const f = useFabricToBuy(refId, label, first, forProject);
  if (!canEdit) return null;
  return <FabricToBuyView choices={f.choices} size={f.size} onSize={f.setSize} list={list} onList={f.list} onOrder={f.order} />;
}
