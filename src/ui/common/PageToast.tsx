"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cx, ui } from "./widgets";
import s from "./pageToast.module.css";

/*
 * One message at the bottom of the main pages (SPEC §15.73): what a change did, with Undo while it shows (and Ctrl+Z).
 * A new one replaces the last; it goes after 8 s, or on ✕.
 */

type Toast = { id: number; text: string; undo?: () => Promise<unknown> };
let current: Toast | null = null;
let n = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function showToast(text: string, undo?: () => Promise<unknown>) {
  current = { id: ++n, text, ...(undo ? { undo } : {}) };
  emit();
}
const hide = (id: number) => {
  if (current?.id !== id) return;
  current = null;
  emit();
};

export function PageToast() {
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
  if (!toast) return null;
  return (
    <div className={s.toast} role="status" key={toast.id} data-testid="page-toast">
      <span>{toast.text}</span>
      {toast.undo && (
        <button type="button" className={cx(ui.btn, ui.sm, s.undo)} onClick={() => {
          hide(toast.id);
          void toast.undo!();
        }}>{t("undo")}</button>
      )}
      <button type="button" className={s.close} onClick={() => hide(toast.id)} aria-label={t("close")}>✕</button>
    </div>
  );
}
