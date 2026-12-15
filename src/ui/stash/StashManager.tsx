"use client";

import type { ColorEntry } from "@/core/color/colorEntry";
import type { Held } from "@/core/projects/plan";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { BuyActionsView, ComingChipView, GoToView, ManagerRowView } from "./StashManagerView";
import { StashControls } from "./StashControls";
import { useBuyActions, useComingChip, useGoTo } from "./useStashManager";

/*
 * The Stash manager (BACKLOG B61): the logic is in `useStashManager.ts`, the looks in `StashManagerView.tsx`; these
 * are the connected parts the pages use.
 */

/** What's on its way of a colour, as a chip that opens Received · Cancel (read-only: just the chip). */
export function ComingChip({ coming, label, canEdit }: { coming: ThreadStash | BeadStash; label: string; canEdit: boolean }) {
  const c = useComingChip(coming, label);
  return <ComingChipView what={c.what} label={label} canEdit={canEdit} onReceive={c.receive} onCancel={c.cancel} />;
}

/** A colour's row in the Stash view: its − and +, the amount between them typed into, and what's on its way. */
export function ManagerRow({ entry, kind, items, held, missing = 0, canEdit }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; held: Held | undefined; missing?: number; canEdit: boolean }) {
  return <ManagerRowView items={items} controls={<StashControls entry={entry} kind={kind} items={items} held={held} missing={missing} canEdit={canEdit} typed />}
    chip={(coming) => <ComingChip coming={coming} label={`${entry.brand} ${entry.code}`} canEdit={canEdit} />} />;
}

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
