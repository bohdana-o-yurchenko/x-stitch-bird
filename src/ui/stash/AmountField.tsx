"use client";

import type { ColorEntry } from "@/core/color/colorEntry";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { AmountFieldView } from "./AmountFieldView";
import { useAmountField } from "./useAmountField";

/** The amount between − and +, typed into (BACKLOG B61). */
export function AmountField({ item, entry, stored, words, canEdit }: { item: ThreadStash | BeadStash; entry: ColorEntry; stored: StashItem | undefined; words: string; canEdit: boolean }) {
  const f = useAmountField({ item, entry, stored });
  return <AmountFieldView id={item.id} entry={entry} words={words} canEdit={canEdit} {...f} />;
}
