"use client";

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { computeUsage, entryCount, partialCount } from "@/core/calculator/usage";
import { isPointBead } from "@/core/entryKinds/registry";
import { keyView, LONG_KEY, UNIT } from "@/core/pattern/keyView";
import { swapPlacement } from "@/core/pattern/swap";
import type { KeyEntry, KeyIndex } from "@/core/pattern/types";
import { specialDef } from "@/core/specials/specials";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { useEntryLabel, useKeyRowLabels } from "../i18n/labels";

/** What Replace key in selection is about: what the selection has, what the chosen one can become, and doing it. */
export function useReplaceKey(onClose: () => void) {
  const run = useCommand();
  const ed = useEditor();
  const key = useEditorState((st) => st.doc.key);
  const active = useEditorState((st) => st.activeEntry);
  // the selection can't change while the dialog is open: counted once
  const counts = useMemo(() => ed.selection.keyCounts(), [ed]);
  // what it may become: how many of it the whole design has, as the key says
  const inDesign = useMemo(() => new Map([...computeUsage(ed.doc).perEntry].map(([k, u]) => [k, entryCount(u) + partialCount(u)])), [ed]);
  const present = key.flatMap((e, i) => (e && i && counts.has(i) ? [i] : []));
  const [from, setFrom] = useState<KeyIndex>(() => (counts.has(active) ? active : [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0));
  // what it may become: an entry placed the same way (core/pattern/swap) — a special stitch only of the same size
  const fe = key[from];
  const fits = (e: KeyEntry) => {
    if (!fe || swapPlacement(e) !== swapPlacement(fe)) return false;
    if (e.t !== "special") return true;
    const a = specialDef(ed.doc, fe.special), b = specialDef(ed.doc, e.special);
    return !!a && !!b && a.w === b.w && a.h === b.h;
  };
  const targets = key.flatMap((e, i) => (e && i && i !== from && fits(e) ? [i] : []));
  const [to, setTo] = useState<KeyIndex>(() => (active !== from && targets.includes(active) ? active : 0));
  const chosenTo = targets.includes(to) ? to : 0;
  const replace = () => {
    if (!from || !chosenTo) return false;
    run("selection.replaceKey", { from, to: chosenTo });
  };
  const confirm = () => {
    if (replace() !== false) onClose();
  };
  const palette = useEditorState((st) => st.palette);
  const label = useEntryLabel();
  const summary = (k: KeyIndex) => ({ slot: k > 0 ? palette[k] : undefined, title: k ? label(k).title : "" });
  return { counts, inDesign, present, from, setFrom, targets, to: chosenTo, setTo, replace, confirm, fromEntry: summary(from), toEntry: summary(chosenTo) };
}

export type ReplaceKeyVM = ReturnType<typeof useReplaceKey>;

export interface EntryListProps {
  heading: string;
  entries: KeyIndex[];
  value: KeyIndex;
  onChange: (k: KeyIndex) => void;
  counts?: Map<KeyIndex, number>;
  onConfirm: () => void;
  autoFocus?: boolean;
  testId: string;
  empty?: string;
}

/** One of the two lists: its rows, the search and groups once long, and what the keys do. */
export function useEntryList({ entries, value, onChange, counts, onConfirm, autoFocus }: EntryListProps) {
  const ed = useEditor();
  const key = useEditorState((st) => st.doc.key);
  const palette = useEditorState((st) => st.palette);
  const rowLabel = useKeyRowLabels();
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const long = entries.length >= LONG_KEY;
  const only = new Set(entries);
  const groups = keyView(ed.doc, (k) => counts?.get(k) ?? 0, { query: long ? query : "", sort: "added", grouped: long })
    .map((g) => ({ ...g, entries: g.entries.filter((k) => only.has(k)) }))
    .filter((g) => g.entries.length);
  const shown = groups.flatMap((g) => g.entries);

  // the choice stays in view as it moves
  useLayoutEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-entry="${value}"]`)?.scrollIntoView({ block: "nearest" });
  }, [value, query]);
  useLayoutEffect(() => {
    if (autoFocus) list.current?.focus();
  }, [autoFocus]);

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = shown.indexOf(value);
    const go = (i: number) => {
      e.preventDefault();
      const k = shown[Math.max(0, Math.min(shown.length - 1, i))];
      if (k) onChange(k);
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at <= 0 ? 0 : at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(shown.length - 1);
    else if (e.key === "Enter") {
      e.preventDefault();
      onConfirm();
    } else if (long && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // typing while in the list: straight into the search
      search.current?.focus();
    }
  };
  const searchKeys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && query) {
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setQuery("");
    } else if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      if (shown.length && !shown.includes(value)) onChange(shown[0]!);
      list.current?.focus();
    }
  };
  const pick = (k: KeyIndex) => {
    onChange(k);
    list.current?.focus();
  };

  const row = (k: KeyIndex, grouped: boolean) => {
    const e = key[k]!;
    return { k, slot: palette[k], ...rowLabel(k, grouped), n: counts?.get(k), unit: isPointBead(e) ? ("bead" as const) : UNIT[e.t] };
  };
  return { list, search, long, query, setQuery, move, searchKeys, pick, matches: shown.length, groups: groups.map((g) => ({ kind: g.kind, rows: g.entries.map((k) => row(k, g.kind !== null)) })) };
}

export type EntryListVM = ReturnType<typeof useEntryList>;
