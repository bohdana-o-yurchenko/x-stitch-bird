"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { keyOf } from "@/core/keys/keyOf";
import { Toast, TOAST_MS, ToastStack, useLeavingList } from "../kit";

/*
 * One message at the bottom of the main pages (SPEC §15.73): what a change did, with Undo while it shows (and Ctrl+Z).
 * A new one replaces the last; it goes after 6 s, or on ✕. One that failed (`showError`) is red and stays till ✕, also
 * under a newer one that went well.
 */

type Toast = { id: number; text: string; bad?: boolean; undo?: () => Promise<unknown>; action?: string };
const NONE: readonly Toast[] = [];
let current = NONE;
let n = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** A message after an action; `undo` takes it back (its button says `action`, else Undo — "Take the one from Android, 13:52", "Restore it"). */
export function showToast(text: string, undo?: () => Promise<unknown>, action?: string) {
  add({ id: ++n, text, undo, action });
}
/** What the person started didn't work: a red message that stays until it is closed. `again` tries it once more (its button says `action`). */
export function showError(text: string, again?: () => Promise<unknown>, action?: string) {
  add({ id: ++n, text, bad: true, undo: again, action });
}
/** One of each kind at most: a failure isn't covered by the next thing that went well. */
function add(toast: Toast) {
  current = [...current.filter((x) => x.bad && !toast.bad), toast];
  emit();
}
const hide = (id: number) => {
  if (!current.some((x) => x.id === id)) return;
  current = current.filter((x) => x.id !== id);
  emit();
};

/** `bottom` lifts it over a status bar (the editor). */
export function PageToast({ bottom }: { bottom?: number } = {}) {
  const t = useTranslations("toastsPage");
  const list = useSyncExternalStore(subscribe, () => current, () => NONE);
  const toast = list.find((x) => !x.bad);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hide(toast.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  // Ctrl+Z (⌘Z) while it shows takes the change back — but not from a field being typed in (BACKLOG B45)
  useEffect(() => {
    if (!toast?.undo) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || keyOf(e) !== "z") return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault();
      hide(toast.id);
      void toast.undo!();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [toast]);
  // the last one stays while it goes out
  const shown = useLeavingList(list, (x) => x.id);
  if (!shown.length) return null;
  return (
    <ToastStack bottom={bottom}>
      {shown.map(({ item: x, leaving }) => (
        <Toast
          key={x.id}
          leaving={leaving}
          testId="page-toast"
          bad={x.bad}
          onClose={() => hide(x.id)}
          action={x.undo && { label: x.action ?? t("undo"), onClick: () => {
            hide(x.id);
            void x.undo!();
          } }}
        >
          {x.text}
        </Toast>
      ))}
    </ToastStack>
  );
}
