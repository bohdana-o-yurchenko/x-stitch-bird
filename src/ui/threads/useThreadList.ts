"use client";

import { useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { useCopyCode } from "../common/useCopyCode";
import type { Item } from "@/core/catalog/inventoryView";
import { useWindowed } from "../hooks/useWindowed";

/**
 * A colour list's behaviour, without its look: the rows in view (`useWindowed` — a whole catalogue is thousands), the
 * arrows moving the pick round the grid, the code clicked copying itself.
 */
export function useThreadList<I extends Item<unknown>>({ items, view, withControls, lines, picked, onPick, copy }: {
  items: readonly I[]; view: string; withControls: boolean; picked?: string | null; onPick: (i: I) => void; copy?: (i: I) => string;
  /** Rows of its own an item takes (the Stash view: one per Preciosa size); none: one item, one place. Kept the same between renders. */
  lines?: (i: I) => number;
}) {
  const copyCode = useCopyCode();
  const codeOf = (i: I) => copy?.(i) ?? `${i.entry.brand} ${i.entry.code}`;
  // the code clicked: copied too (the row is shown as by any click)
  const pick = (ev: MouseEvent, i: I) => {
    if ((ev.target as Element).closest("[data-copy]")) copyCode(codeOf(i));
    onPick(i);
  };
  const list = useRef<HTMLUListElement>(null);
  // what's drawn, one of the same height each: the items, or their rows
  const rows = useMemo(() => items.flatMap((item) => Array.from({ length: lines?.(item) ?? 1 }, (_, line) => ({ item, line }))), [items, lines]);
  const ids = useMemo(() => rows.map((r) => r.item.entry.id), [rows]);
  const { from, to, cols, padding, reveal } = useWindowed(list, ids, `${view}${withControls}${!!lines}`);
  // the arrows move the pick round the grid (up and down by a row of the gallery)
  const move = (ev: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[ev.key];
    const at = picked ? ids.indexOf(picked) : -1;
    if (!step || at < 0) return;
    // past the picked one's other rows
    let n = at + step;
    while (ids[n] === picked) n += step;
    const next = rows[n]?.item;
    if (!next) return;
    ev.preventDefault();
    onPick(next);
    reveal(n);
    const colour = `[data-colour="${CSS.escape(next.entry.id)}"]`;
    ev.currentTarget.querySelector<HTMLElement>(`button${colour}, ${colour} button`)?.focus();
  };
  return { list, rows, from, to, padding, codeOf, copyOf: (i: I) => copyCode(codeOf(i)), pick, move };
}
