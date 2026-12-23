"use client";

import { useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { useCopyCode } from "../common/useCopyCode";
import type { Item } from "@/core/catalog/inventoryView";
import { useWindowed } from "../hooks/useWindowed";

/**
 * A colour list's behaviour, without its look: the rows in view (`useWindowed` — a whole catalogue is thousands), the
 * arrows moving the pick round the grid, the code clicked copying itself.
 */
export function useThreadList<I extends Item<unknown>>({ items, view, withControls, picked, onPick, copy }: {
  items: readonly I[]; view: string; withControls: boolean; picked?: string | null; onPick: (i: I) => void; copy?: (i: I) => string;
}) {
  const copyCode = useCopyCode();
  const codeOf = (i: I) => copy?.(i) ?? `${i.entry.brand} ${i.entry.code}`;
  // the code clicked: copied too (the row is shown as by any click)
  const pick = (ev: MouseEvent, i: I) => {
    if ((ev.target as Element).closest("[data-copy]")) copyCode(codeOf(i));
    onPick(i);
  };
  const list = useRef<HTMLUListElement>(null);
  const ids = useMemo(() => items.map((i) => i.entry.id), [items]);
  const { from, to, cols, padding, reveal } = useWindowed(list, ids, `${view}${withControls}`);
  // the arrows move the pick round the grid (up and down by a row of the gallery)
  const move = (ev: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[ev.key];
    const at = picked ? ids.indexOf(picked) : -1;
    if (!step || at < 0) return;
    const next = items[at + step];
    if (!next) return;
    ev.preventDefault();
    onPick(next);
    reveal(at + step);
    ev.currentTarget.querySelector<HTMLElement>(`[data-colour="${CSS.escape(next.entry.id)}"]`)?.focus();
  };
  return { list, from, to, padding, codeOf, pick, move };
}
