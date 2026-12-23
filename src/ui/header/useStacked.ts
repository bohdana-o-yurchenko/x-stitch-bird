"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/** True when the header's items don't fit on one row; the toolbar then gets a row of its own. */
export function useStacked(bar: RefObject<HTMLElement | null>) {
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    const el = bar.current!;
    const measure = () => {
      const items = [...el.children] as HTMLElement[];
      // the toolbar's own width, not its (full-width) slot
      const widths = items.map((c) => (c.dataset.slot === "tools" ? (c.firstElementChild as HTMLElement).offsetWidth : c.dataset.slot === "spacer" ? 0 : c.offsetWidth));
      const style = getComputedStyle(el);
      const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setStacked(widths.reduce((a, b) => a + b, 0) + parseFloat(style.columnGap) * (items.length - 1) > room);
    };
    // once now, before the first paint (B65: the toolbar's row is there from the start, nothing is pushed down)
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [bar]);
  return stacked;
}
