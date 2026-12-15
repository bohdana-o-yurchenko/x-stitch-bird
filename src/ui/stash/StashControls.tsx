"use client";

import type { ColorEntry } from "@/core/color/colorEntry";
import type { Held } from "@/core/projects/plan";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import { AmountField } from "./AmountField";
import { FabricStashControlsView, StashControlsView } from "./StashControlsView";
import { useAmount } from "./StashSection";
import { useFabricStashSteps, useStashSteps } from "./useStashSteps";

export { Capsule, type CapsuleOption } from "./StashControlsView";
export { useStashSteps } from "./useStashSteps";

/** Floss or beads in a list's row. Preciosa: a line for each size there is. */
export function StashControls({ entry, kind, items, held, missing = 0, canEdit, typed }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; held: Held | undefined; missing?: number; canEdit: boolean; typed?: boolean }) {
  const amount = useAmount();
  const steps = useStashSteps(entry.code, entry);
  return <StashControlsView entry={entry} kind={kind} items={items} held={held} missing={missing} canEdit={canEdit} amount={amount} steps={steps}
    renderField={typed ? (item, stored, words) => <AmountField item={item} entry={entry} stored={stored} words={words} canEdit={canEdit} /> : undefined} />;
}

/** Fabric in a list's row: − a piece there is (a free one first), + one of the usual cuts. */
export function FabricStashControls({ refId, code, pieces, booked, missing = 0, canEdit }: { refId: string; code: string; pieces: readonly FabricStash[]; booked: ReadonlyMap<string, string> | undefined; missing?: number; canEdit: boolean }) {
  const { take, add } = useFabricStashSteps(refId, code, pieces, booked);
  return <FabricStashControlsView pieces={pieces} booked={booked} missing={missing} canEdit={canEdit} take={take} add={add} />;
}
