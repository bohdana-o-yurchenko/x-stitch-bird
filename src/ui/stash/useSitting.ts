import { useSyncExternalStore, type KeyboardEvent } from "react";
import { sittingSize, sittingVersion, subscribe, undoLast } from "@/editor/stashSitting";

/*
 * The Stash view's sitting as the page sees it (editor/stashSitting), and Go to's field, where Enter after typing the
 * amount it led to goes back.
 */

/** The colour Go to led to: Enter after typing its amount goes back to Go to. */
export const goTo: { from: string | null; input: HTMLInputElement | null } = { from: null, input: null };

export const useSitting = () => {
  useSyncExternalStore(subscribe, sittingVersion, () => 0);
  return sittingSize();
};

/** The rows' amounts in the page's order; the one after (or before) this one. */
export function focusNext(from: HTMLElement, by: 1 | -1) {
  const all = [...document.querySelectorAll<HTMLElement>("[data-amount] > button")];
  const next = all[all.indexOf(from) + by];
  if (!next) return;
  next.focus();
  next.scrollIntoView({ block: "nearest" });
}

/** Ctrl+Z on an amount: the sitting's last change goes back, and its amount has the keys. */
export function undoOnKey(e: KeyboardEvent) {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== "z" || !(e.target instanceof HTMLButtonElement)) return;
  e.preventDefault();
  const id = undoLast();
  if (id) document.querySelector<HTMLElement>(`[data-stash="${CSS.escape(id)}"] [data-amount] > button`)?.focus();
}

/** After a typed amount and Enter: back to Go to where it led to this colour, else on to the next row's. */
export function entered(colour: string, button: HTMLElement, by: 1 | -1) {
  if (goTo.from !== colour || !goTo.input) return focusNext(button, by);
  goTo.from = null;
  goTo.input.focus();
  goTo.input.select();
}
