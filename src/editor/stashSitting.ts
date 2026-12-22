import type { StashItem } from "@/core/stash/stash";
import { stashStore } from "./stash";

/*
 * The Stash view's sitting (BACKLOG B61): what each colour typed in was before, in the order of the changes — Ctrl+Z
 * takes back the last, *Undo all* the lot.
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
export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** Goes up with every change to the sitting. */
export const sittingVersion = () => version;
/** How many colours the sitting has changed. */
export const sittingSize = () => first.size;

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
  emit();
}
