"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Where the key list (and the side panel) were scrolled to. The key form takes the whole panel, so the list is
 * built anew when it closes: it comes back where it was — or, if it was at the very bottom and an entry was added,
 * moved on just enough to show the new entry (at the new bottom, or in its group) — before anything is painted.
 */
const scrollMemory = { top: 0, atBottom: false, count: 0, sideTop: 0 };

/** Keeps the key list's scroll position across the key form (see `scrollMemory`). */
export function useListScroll(count: number, active: number) {
  const list = useRef<HTMLDivElement>(null), countNow = useRef(count);
  useLayoutEffect(() => {
    countNow.current = count;
  }, [count]);
  useLayoutEffect(() => {
    const el = list.current, side = el?.closest("aside");
    if (!el) return;
    if (side) side.scrollTop = scrollMemory.sideTop;
    el.scrollTop = scrollMemory.top;
    const added = el.querySelector<HTMLElement>(`[data-entry="${active}"]`);
    if (scrollMemory.atBottom && count > scrollMemory.count && added) {
      const row = added.getBoundingClientRect(), box = el.getBoundingClientRect();
      if (row.bottom > box.bottom) el.scrollTop += row.bottom - box.bottom;
      else if (row.top < box.top) el.scrollTop -= box.top - row.top;
    }
    const save = () => {
      scrollMemory.top = el.scrollTop;
      scrollMemory.atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
      scrollMemory.count = countNow.current;
      scrollMemory.sideTop = side?.scrollTop ?? 0;
    };
    save();
    el.addEventListener("scroll", save);
    side?.addEventListener("scroll", save);
    return () => {
      el.removeEventListener("scroll", save);
      side?.removeEventListener("scroll", save);
    };
    // once per showing of the list: the form replaces it, and it is built again after
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return list;
}
