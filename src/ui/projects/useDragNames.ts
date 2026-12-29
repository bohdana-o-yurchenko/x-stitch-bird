"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { calm, DUR } from "../kit";

/*
 * While a project is dragged, the names of the statuses are where it can go (the canvas, "A project is dragged"): those
 * out of view come to the nearest edge of the window, in order, none over another; those in view stay. An empty status
 * has no room in the list, so its name shows only now, between its neighbours. They keep to the edge while the page
 * scrolls. Nothing in the list moves: the names are only shifted (`--dy` of each group, by `data-names` of the list).
 */

/** The room round a name's two lines that is tinted with them (Group's head), and how close names stand in a low window. */
const ROOM = 5, CLOSE = 30;
/** Kept clear at the window's edges: wider than the strip where the browser scrolls by itself. */
const EDGE = 24;

/** The same places kept inside a window `h` high, in order, `pitch` apart at least: none over another. */
export function held(natural: readonly number[], h: number, pitch: number): number[] {
  const n = natural.length, y = [...natural];
  if (!n) return y;
  const lo = Math.max(EDGE, y[0]!), gap = Math.min(pitch, Math.max(CLOSE, (h - EDGE - lo) / n)), hi = h - EDGE - gap;
  for (let i = 0; i < n; i++) y[i] = Math.max(y[i]!, i ? y[i - 1]! + gap : lo);
  for (let i = n - 1; i >= 0; i--) y[i] = Math.max(Math.min(y[i]!, i < n - 1 ? y[i + 1]! - gap : hi), lo + i * gap);
  return y;
}

/** Gives the list's ref; `on`: while something is dragged. */
export function useDragNames(on: boolean) {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = list.current;
    if (!root || !on) return;
    const scroller = root.closest<HTMLElement>("[data-page-scroller]");
    const groups = [...root.querySelectorAll<HTMLElement>("[data-group]")];
    const names = groups.map((g) => g.querySelector<HTMLElement>("h2"));
    const pitch = Math.ceil(Math.max(CLOSE, ...names.map((el) => el?.parentElement?.offsetHeight ?? 0))) + 2 * ROOM;
    let shift = groups.map(() => 0);
    /** Where each name stands by itself, in the window; an empty group's: just above the next one. */
    const places = () => {
      const top = scroller?.getBoundingClientRect().top ?? 0;
      const real = names.map((el, i) => (el ? el.getBoundingClientRect().top - top - shift[i]! : 0));
      const natural = [...real];
      for (let i = natural.length - 2; i >= 0; i--) if (groups[i]!.dataset.empty !== undefined) natural[i] = natural[i + 1]! - pitch;
      return { real, natural, h: scroller?.clientHeight ?? window.innerHeight };
    };
    const put = (y: readonly number[], real: readonly number[]) => {
      shift = y.map((v, i) => v - real[i]!);
      groups.forEach((g, i) => {
        g.style.setProperty("--dy", `${shift[i]!.toFixed(1)}px`);
        // only a name that has left its place lies over rows, and needs a ground under it
        g.toggleAttribute("data-moved", Math.abs(shift[i]!) >= 1);
      });
    };
    const paint = () => {
      const p = places();
      put(held(p.natural, p.h, pitch), p.real);
    };
    // a name out of view starts right behind its edge, however far its rows are
    const { real, natural, h } = places(), goal = held(natural, h, pitch);
    const above = natural.map((y) => y + pitch <= 0).lastIndexOf(true), below = natural.findIndex((y) => y >= h);
    root.dataset.names = "hold";
    put(natural.map((y, i) => (i <= above ? Math.max(y, goal[i]! - goal[above]! - pitch) : below >= 0 && i >= below ? Math.min(y, goal[i]! + h - goal[below]!) : y)), real);
    void root.offsetHeight;
    root.dataset.names = calm() ? "hold" : "in";
    put(goal, real);
    const settled = setTimeout(() => (root.dataset.names = "hold"), DUR.base);
    // while the page scrolls the names keep to the edge, with no delay
    const follow = () => {
      root.dataset.names = "hold";
      paint();
    };
    scroller?.addEventListener("scroll", follow, { passive: true });
    return () => {
      clearTimeout(settled);
      scroller?.removeEventListener("scroll", follow);
      // back to their own places
      root.dataset.names = calm() ? "" : "back";
      groups.forEach((g) => {
        g.style.removeProperty("--dy");
        g.removeAttribute("data-moved");
      });
    };
  }, [on]);
  // the way back over: nothing is left moved
  useEffect(() => {
    const root = list.current;
    if (on || !root) return;
    const t = setTimeout(() => delete root.dataset.names, DUR.fast);
    return () => clearTimeout(t);
  }, [on]);
  return list;
}
