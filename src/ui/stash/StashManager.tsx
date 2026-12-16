"use client";

import type { ColorEntry } from "@/core/color/colorEntry";
import { BuyActionsView, GoToView } from "./StashManagerView";
import { useBuyActions, useGoTo } from "./useStashManager";

/*
 * The Stash manager (BACKLOG B61): the logic is in `useStashManager.ts`, the looks in `StashManagerView.tsx`; these
 * are the connected parts the pages use.
 */

/** Go to a code (the Stash view, by the sort): its amount focused, typed into at once. */
export function GoTo({ kind, shown, onMissing }: { kind: "thread" | "bead"; shown: readonly { entry: ColorEntry }[]; onMissing?: (code: string) => void }) {
  const g = useGoTo(kind, shown, onMissing);
  return <GoToView code={g.code} input={g.input} onCode={g.setCode} onGo={g.go} />;
}

/** Buying a colour, in its panel: on the shopping list or off it, ordered; what's on its way — received or cancelled. */
export function BuyActions({ entry, kind }: { entry: ColorEntry; kind: "thread" | "bead" }) {
  const b = useBuyActions(entry, kind);
  return <BuyActionsView unit={b.unit} one={b.one} listed={b.listed} coming={b.coming} onReceive={b.receive} onCancel={b.cancel} onUnlist={b.unlist} onList={b.list} onOrderOne={b.orderOne} />;
}
