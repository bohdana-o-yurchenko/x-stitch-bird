"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { calm } from "../kit";
import { listBox, listScroller, listView } from "./listScroll";

/** How far under the top of the list a group counts as the one being read, and where a chosen one comes to stand, px. */
const LINE = 60, REST = 16;
/** So long after the last move of the list the way to a chosen group is over. */
const SETTLED = 700;
/** What scrolls the list by the person's own hand. */
const OWN = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

const groupsOf = () => [...(listBox()?.querySelectorAll<HTMLElement>("[data-group]") ?? [])];

/** The group at the top of the list: the last one that has come to its line. */
function atTop(): string | null {
  const view = listView(), groups = groupsOf();
  if (!view || !groups.length) return null;
  return (groups.filter((g) => g.getBoundingClientRect().top <= view.top + LINE).at(-1) ?? groups[0]!).dataset.group ?? null;
}

function makeReading() {
  let current: string | null = null, say = () => {};
  /** On the way to a group: what passes by isn't being read. */
  let stop: (() => void) | null = null;
  const set = (key: string | null) => {
    if (key === current) return;
    current = key;
    say();
  };
  const read = () => {
    if (!stop) set(atTop());
  };

  /** `list`: what names its state; another one is read anew. */
  function watch(list: string | null, changed: () => void) {
    if (list === null) return () => {};
    say = changed;
    let frame = 0;
    const later = (e: Event) => {
      if (e.target !== listScroller()) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    document.addEventListener("scroll", later, { passive: true, capture: true });
    // a group folds, the rows come, the window changes
    const sizes = new ResizeObserver(read), box = listBox();
    if (box) sizes.observe(box.firstElementChild ?? box);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", later, { capture: true });
      sizes.disconnect();
    };
  }

  function go(key: string) {
    stop?.();
    set(key);
    let timer = 0;
    const wait = () => {
      clearTimeout(timer);
      timer = window.setTimeout(end, SETTLED);
    };
    const move = () => {
      const group = groupsOf().find((g) => g.dataset.group === key), scroller = listScroller(), view = listView();
      if (group && scroller && view) scroller.scrollTo({ top: scroller.scrollTop + group.getBoundingClientRect().top - view.top - REST, behavior: calm() ? "instant" : "smooth" });
    };
    // it was folded: there is further to go once it has opened
    const grown = (e: Event) => {
      if (!(e.target instanceof Element && e.target.closest("[data-group]"))) return;
      wait();
      move();
    };
    // the person scrolls by themselves: they read again
    const own = (e: Event) => {
      if (e.type === "wheel" || !(e.target instanceof Element && e.target.closest("[data-group-nav]"))) end();
    };
    // the list may have to be drawn first: another order, a group opened
    const frame = requestAnimationFrame(move);
    function end() {
      stop = null;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", wait, true);
      document.removeEventListener("transitionend", grown, true);
      for (const e of OWN) document.removeEventListener(e, own, true);
    }
    stop = end;
    document.addEventListener("scroll", wait, { passive: true, capture: true });
    document.addEventListener("transitionend", grown, true);
    for (const e of OWN) document.addEventListener(e, own, { passive: true, capture: true });
    wait();
  }

  return { watch, go, current: () => current };
}

/**
 * Which group of a list is being read (Projects' statuses, My designs' designers), and the way to one: `go(key)` says it at
 * once and brings the group (`data-group`) to the top of the list. `list`: what names the list's state (its groups); null: it isn't
 * in these groups now, none is read.
 * Kept by the names alone (common/ListNav), so the list isn't drawn anew as it scrolls.
 */
export function useReading(list: string | null): { current: string | null; go: (key: string) => void } {
  const [reading] = useState(makeReading);
  const watch = useCallback((changed: () => void) => reading.watch(list, changed), [reading, list]);
  const current = useSyncExternalStore(watch, reading.current, () => null);
  return { current: list === null ? null : current, go: reading.go };
}
