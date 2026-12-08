import { stashStore } from "@/editor/stash";
import type { StashItem } from "@/core/stash/stash";
import { useSyncExternalStore } from "react";

/*
 * The Stash view's sitting (BACKLOG B61): what each colour typed in was before, in the order of the changes — Ctrl+Z
 * takes back the last, *Undo all* the lot; and Go to's field, where Enter in the field it led to goes back.
 */

// ——— the sitting: what each changed colour was before, and the order of the changes ———
type Before = { id: string; was: StashItem | undefined };
let first = new Map<string, StashItem | undefined>();
let stack: Before[] = [];
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** The last field left by Go to: Enter there goes back to Go to. */
export const goTo: { from: string | null; input: HTMLInputElement | null } = { from: null, input: null };

export function record(id: string, was: StashItem | undefined) {
  if (!first.has(id)) first.set(id, was);
  stack.push({ id, was });
  emit();
}
const restore = (id: string, was: StashItem | undefined) => (was ? stashStore.put(was) : stashStore.remove(id));

/** Ctrl+Z: the last field back as it was. False: nothing to take back. */
export function undoLast(): string | null {
  const last = stack.pop();
  if (!last) return null;
  restore(last.id, last.was);
  if (!stack.some((b) => b.id === last.id)) first.delete(last.id);
  emit();
  return last.id;
}

export async function undoAll(): Promise<boolean> {
  const put = [...first.values()].filter((x): x is StashItem => !!x);
  const remove = [...first].filter(([, was]) => !was).map(([id]) => id);
  const ok = await stashStore.change(put, remove);
  if (ok) {
    first = new Map();
    stack = [];
    emit();
  }
  return ok;
}

/** A new sitting (the page left, another kind shown). */
export function forget() {
  first = new Map();
  stack = [];
  goTo.from = null;
  emit();
}

export const useSitting = () => {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return first.size;
};

/** The fields in the page's order; the one after (or before) this one. */
export function focusNext(from: HTMLElement, by: 1 | -1) {
  const all = [...document.querySelectorAll<HTMLInputElement>("input[data-amount]")];
  const next = all[all.indexOf(from as HTMLInputElement) + by];
  if (!next) return;
  next.focus();
  next.scrollIntoView({ block: "nearest" });
}

