import { useSyncExternalStore } from "react";
import { sittingSize, sittingVersion, subscribe } from "@/editor/stashSitting";

/*
 * The Stash view's sitting as the page sees it (editor/stashSitting), and Go to's field, where Enter in the field it
 * led to goes back.
 */

/** The last field left by Go to: Enter there goes back to Go to. */
export const goTo: { from: string | null; input: HTMLInputElement | null } = { from: null, input: null };

export const useSitting = () => {
  useSyncExternalStore(subscribe, sittingVersion, () => 0);
  return sittingSize();
};

/** The fields in the page's order; the one after (or before) this one. */
export function focusNext(from: HTMLElement, by: 1 | -1) {
  const all = [...document.querySelectorAll<HTMLInputElement>("input[data-amount]")];
  const next = all[all.indexOf(from as HTMLInputElement) + by];
  if (!next) return;
  next.focus();
  next.scrollIntoView({ block: "nearest" });
}

