"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Toast, ToastStack, useLeavingList } from "../kit";

/*
 * One message at the bottom of the main pages (SPEC §15.73): what a change did, with Undo while it shows (and Ctrl+Z).
 * A new one replaces the last; it goes after 8 s, or on ✕.
 */

type Toast = { id: number; text: string; undo?: () => Promise<unknown>; action?: string };
let current: Toast | null = null;
let n = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** A message after an action; `undo` takes it back (its button says `action`, else Undo — "Take the one from Android, 13:52", "Restore it"). */
export function showToast(text: string, undo?: () => Promise<unknown>, action?: string) {
  current = { id: ++n, text, ...(undo ? { undo } : {}), ...(action ? { action } : {}) };
  emit();
}
const hide = (id: number) => {
  if (current?.id !== id) return;
  current = null;
  emit();
};

/** `bottom` lifts it over a status bar (the editor). */
export function PageToast({ bottom }: { bottom?: number } = {}) {
  const t = useTranslations("toastsPage");
  const toast = useSyncExternalStore(subscribe, () => current, () => null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hide(toast.id), 8000);
    return () => clearTimeout(timer);
  }, [toast]);
  // Ctrl+Z (⌘Z) while it shows takes the change back — but not from a field being typed in (BACKLOG B45)
  useEffect(() => {
    if (!toast?.undo) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z") return;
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
  const list = useMemo(() => (toast ? [toast] : []), [toast]);
  const shown = useLeavingList(list, (x) => x.id);
  if (!shown.length) return null;
  return (
    <ToastStack bottom={bottom}>
      {shown.map(({ item: x, leaving }) => (
        <Toast
          key={x.id}
          leaving={leaving}
          testId="page-toast"
          closeLabel={t("close")}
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
