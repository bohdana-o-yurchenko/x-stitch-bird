"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { skeinMetres } from "@/core/calculator/skeins";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { beadFieldValue, formatThread, parseBeads, parseThread, withBeadField, type BeadField } from "@/core/stash/typed";
import { wantUnitOf } from "@/core/stash/wants";
import { stashStore } from "@/editor/stash";
import { showToast } from "../common/PageToast";
import { record, undoLast } from "@/editor/stashSitting";
import { focusNext, goTo } from "./useSitting";

/** The bead field's unit: packs, beads (big ones) or grams (Preciosa). */
const beadField = (e: Pick<ColorEntry, "brand" | "pack"> | undefined): BeadField => wantUnitOf("bead", e) as BeadField;

/**
 * The amount between − and +, typed into (BACKLOG B61), without its look: what's typed, whether it's an amount, and
 * Enter saving it and going to the next row's.
 */
export function useAmountField({ item, entry, stored }: { item: ThreadStash | BeadStash; entry: ColorEntry; stored: StashItem | undefined }) {
  const t = useTranslations("stash");
  const m = t("metreMark");
  const field = item.what === "bead" ? beadField(libraryColor(entry.id) ?? entry) : null;
  const value = item.what === "thread" ? formatThread(item, m) : beadFieldValue(item, field!);
  /**
   * What's typed, and whether the field is in use. In use with nothing typed it shows what's stored, as it changes
   * (undo, another device); not in use, the words for it.
   */
  const [draft, setDraft] = useState<string | null>(null);
  const [inUse, setInUse] = useState(false);
  const text = draft ?? value;
  const input = useRef<HTMLInputElement | null>(null);
  // the number changed under the field in use: selected again, so typing replaces it
  const was = useRef(value);
  useLayoutEffect(() => {
    if (was.current === value) return;
    was.current = value;
    const el = input.current;
    if (inUse && draft === null && el && el === document.activeElement) el.select();
  }, [value, inUse, draft]);
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState(0);
  /** What was saved last from this field: leaving it right after Enter doesn't save it twice. */
  const done = useRef<string | null>(null);

  /** Saves what's typed; false: it isn't an amount (the field says so). */
  const commit = (): boolean => {
    if (draft === null || text.trim() === value || text === done.current) {
      setBad(false);
      return true;
    }
    let next: StashItem;
    if (item.what === "thread") {
      const got = parseThread(text, skeinMetres({ brand: entry.brand }));
      if (!got) return fail();
      next = { ...item, ...got };
    } else {
      const n = parseBeads(text, field!);
      if (n === null) return fail();
      next = withBeadField(item, field!, n);
    }
    setBad(false);
    done.current = text;
    record(item.id, stored);
    stashStore.put(next);
    setSaved((n) => n + 1);
    setDraft(null);
    setInUse(false);
    return true;
  };
  function fail() {
    setBad(true);
    showToast(t("badAmount"));
    return false;
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!commit()) return;
      if (e.key === "Enter" && goTo.from === item.id && goTo.input) {
        goTo.from = null;
        goTo.input.focus();
        goTo.input.select();
        return;
      }
      focusNext(el, e.key === "ArrowUp" || e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape") {
      setDraft(null);
      setBad(false);
    } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && text.trim() === value) {
      // nothing typed here: the sitting's last change goes back
      e.preventDefault();
      const id = undoLast();
      if (id) document.querySelector<HTMLInputElement>(`input[data-amount="${CSS.escape(id)}"]`)?.focus();
    }
  };
  return {
    value, draft: draft ?? (inUse ? value : null), bad, saved,
    onFocus: (e: { currentTarget: HTMLInputElement }) => {
      done.current = null;
      setInUse(true);
      const el = e.currentTarget;
      input.current = el;
      // not if it's been left since: selecting would take the focus back
      requestAnimationFrame(() => document.activeElement === el && el.select());
    },
    onBlur: () => {
      commit();
      setBad(false);
      setDraft(null);
      setInUse(false);
    },
    onChange: (v: string) => setDraft(v),
    onKeyDown: onKey,
  };
}
