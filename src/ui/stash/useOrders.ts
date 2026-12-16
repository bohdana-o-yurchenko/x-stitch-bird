"use client";

import type { Plan } from "@/core/projects/plan";
import type { WantUnit } from "@/core/stash/wants";
import { cancelOrderOf, cancelOrders, changeOrder, getColour, getFabric, receiveOrders, unwant, wantColour, wantFabric, type OrderAmount } from "@/editor/orders";
import { useChange } from "../projects/changes";

/** The toast of a change: its words (each call site words its own), given the plan after it. */
type Say = (after: Plan | null) => string | null;

/**
 * What is done to orders and the shopping list — each a change through `useChange` (shown at once, saved behind, a toast
 * with Undo, "Not saved" on failure). The call sites word their own toasts, so each takes its `say`; the result is
 * whether it was saved.
 */
export function useOrders() {
  const run = useChange();
  return {
    receive: (ids: string[], say: Say) => run(() => receiveOrders(ids), say),
    cancel: (id: string, say: Say) => run(() => cancelOrderOf(id), say),
    cancelAll: (ids: readonly string[], say: Say) => run(() => cancelOrders(ids), say),
    change: (ref: string, kind: "thread" | "bead", unit: string, n: number, say: Say, forProject?: { id: string; want: number }) => run(() => changeOrder(ref, kind, unit, n, forProject), say),
    getColour: (how: "order" | "buy", ref: string, kind: "thread" | "bead", amount: OrderAmount, say: Say, forProject?: { id: string; short: number }) =>
      run(() => getColour(how, ref, kind, amount, forProject), say),
    getFabric: (how: "order" | "buy", projectId: string | null, ref: string, w: number, h: number, say: Say, want?: string) =>
      run(() => getFabric(how, projectId, ref, w, h, want), say),
    /** Put a colour on the list; without `say` quietly (the row shows it). */
    wantColour: (ref: string, kind: "thread" | "bead", unit: WantUnit, n: number, say?: Say) => (say ? run(() => wantColour(ref, kind, unit, n), say) : wantColour(ref, kind, unit, n)),
    wantFabric: (ref: string, w: number, h: number, say: Say) => run(() => wantFabric(ref, w, h), say),
    unwant: (id: string, say: Say) => run(() => unwant(id), say),
  };
}
