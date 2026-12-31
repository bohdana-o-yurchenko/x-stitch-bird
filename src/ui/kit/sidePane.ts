"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { follow, partsOf } from "./ground";
import { calm, CALM, DUR, EASE, play, underWay, WAY } from "./motion";

const EDGE_OUT = "cubic-bezier(0.6, 0, 0.8, 0.3)";

/**
 * A panel that is a column of the page (the editor's, at the right): it comes out of the window's edge and goes back into it, and
 * what is beside it gets the room, or gives it, in the same time, as one thing. `page` is the grid, its second column the
 * panel's; `panel` keeps its width while the column is narrower. Its sections come after it, and go before it. While it runs,
 * `data-room` on the grid is the first column's width with the panel open: what is laid out by that width changes once.
 */
export function useSidePane(page: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, open: boolean) {
  const was = useRef(open), width = useRef(0), runs = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const grid = page.current, side = panel.current;
    if (!grid || !side) return;
    if (open === was.current) {
      if (open) width.current = side.offsetWidth;
      return;
    }
    was.current = open;
    // a narrow window: the panel is a row under the chart
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ");
    const going = runs.current.some(underWay);
    const now = going ? parseFloat(columns[1] ?? "") : open ? 0 : width.current;
    runs.current.forEach((r) => r.cancel());
    runs.current = [];
    grid.removeAttribute("data-room");
    if (columns.length < 2) return;
    if (open) width.current = side.offsetWidth || width.current;
    const full = width.current, ms = open ? DUR.slow : DUR.base, there: Keyframe = { visibility: "visible" };
    if (calm()) return void (open && play(side, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" }));
    const column = (w: number) => ({ gridTemplateColumns: `minmax(0px, 1fr) ${w}px` }), easing = open ? EASE.out : EDGE_OUT;
    runs.current = [play(grid, [column(now), column(open ? full : 0)], ms, { easing }), play(side, [there, there], ms)];
    grid.setAttribute("data-room", String(grid.clientWidth - full));
    const [run] = runs.current;
    run!.finished.then(() => grid.removeAttribute("data-room"), () => {});
    if (open) follow(partsOf(side), `translateX(${2 * WAY.part}px)`, DUR.slow);
    else for (const p of partsOf(side)) runs.current.push(play(p, [{}, { opacity: 0, transform: `translateX(${2 * WAY.part}px)` }], ms * 0.6, { easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }));
  });
}
