"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/** Where the toolbar stands: in the header's row, in a row of its own over the chart, or across the whole window. */
export type ToolsPlace = "one" | "two" | "across";

const outer = (el: HTMLElement) => {
  const s = getComputedStyle(el);
  return el.offsetWidth + parseFloat(s.marginLeft) + parseFloat(s.marginRight);
};
/** The tools' width in one row, however they're wrapped; `tight`: as in the header's row, where some stand closer (`data-tight`). */
const natural = (group: HTMLElement, tight = false): number =>
  ([...group.children] as HTMLElement[]).reduce((w, c) => w + (c.getAttribute("role") === "toolbar" ? natural(c, tight) : tight && c.dataset.tight ? Number(c.dataset.tight) : outer(c)), 0);

/**
 * The toolbar shares the header's row while everything fits (the name may be as narrow as its `data-min`; what stands in the margin isn't in it); else it has a
 * row over the chart's column, and across the window when that column is narrower than the tools. While the panel at the side comes or
 * goes (`data-room`, useSidePane) it stays as it is beside the open panel.
 */
export function useStacked(bar: RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<ToolsPlace>("one");
  useLayoutEffect(() => {
    const el = bar.current!;
    const root = el.closest<HTMLElement>("[data-editor]")!;
    const main = root.querySelector<HTMLElement>(":scope > main")!;
    const measure = () => {
      const tools = root.querySelector<HTMLElement>("[data-toolgroup]")!;
      const wide = natural(tools);
      const items = ([...el.children] as HTMLElement[]).filter((c) => c.dataset.slot !== "tools" && getComputedStyle(c).position !== "absolute");
      const style = getComputedStyle(el);
      const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const used = items.reduce((w, c) => w + (c.dataset.slot === "spacer" ? 0 : c.dataset.min ? Number(c.dataset.min) : c.offsetWidth), 0);
      // in one row the tools and a spacer stand between the items; a gap between each two, and one kept free (the name has it)
      const gaps = parseFloat(style.columnGap) * (items.filter((c) => c.dataset.slot !== "spacer").length + 2);
      setPlace(used + gaps + natural(tools, true) <= room ? "one" : (Number(root.dataset.room) || main.clientWidth) >= wide + 24 ? "two" : "across");
    };
    // once now, before the first paint (B65: the toolbar's row is there from the start, nothing is pushed down)
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(main);
    for (const c of el.children) ro.observe(c);
    for (const c of root.querySelectorAll("[data-toolgroup], [data-toolgroup] > *")) ro.observe(c);
    return () => ro.disconnect();
  }, [bar, place]);
  return place;
}
