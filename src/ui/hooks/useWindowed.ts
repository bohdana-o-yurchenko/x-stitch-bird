"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";

/** Items drawn before the list is measured: enough for a row's height and a gallery's columns. */
const FIRST = 60;
/** Rows drawn beyond each edge of the view: the next one is there for the arrows and Enter. */
const OVERSCAN = 6;

/** What the drawn rows say of the list: items per row, and a row's step (its height and the gap after it). */
type Grid = { cols: number; pitch: number };

/** The nearest ancestor that scrolls — the page itself when none does (a narrow window). */
function scrollerOf(el: HTMLElement): HTMLElement | Window {
  for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return window;
}

/** The part of the screen the scroller shows. */
function viewOf(s: HTMLElement | Window): { top: number; bottom: number } {
  return s instanceof Window ? { top: 0, bottom: s.innerHeight } : s.getBoundingClientRect();
}

/** The grid of the drawn rows: those level with the first make a row; the next row's top gives the step. */
function measure(list: HTMLElement): Grid | null {
  const rows = [...list.children] as HTMLElement[];
  if (!rows.length) return null;
  const top = rows[0]!.offsetTop, cols = Math.max(1, rows.filter((r) => r.offsetTop === top).length);
  const pitch = rows[cols] ? rows[cols]!.offsetTop - top : rows[0]!.offsetHeight;
  return pitch > 0 ? { cols, pitch } : null;
}

/** Where row 0 would be on the screen: the list's padding stands for the rows above those drawn. */
const rowsTop = (el: HTMLElement) => el.getBoundingClientRect().top + el.clientTop;
/** How many times smaller it is seen than it is: in a dialog that is still flying out of its button. */
const scaleOf = (el: HTMLElement) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1) || 1;

/** The items in view and a few rows around: [from, to), whole rows. */
function inView(el: HTMLElement, g: Grid, count: number): [number, number] {
  const view = viewOf(scrollerOf(el)), top = rowsTop(el), step = g.pitch * scaleOf(el), rows = Math.ceil(count / g.cols);
  const first = Math.min(rows, Math.max(0, Math.floor((view.top - top) / step) - OVERSCAN));
  const last = Math.min(rows, Math.max(first, Math.ceil((view.bottom - top) / step) + OVERSCAN));
  return [first * g.cols, Math.min(count, last * g.cols)];
}

/** Every list drawn in part, to bring a colour into it from outside (Go to, a colour just saved). */
const lists = new Set<(id: string) => void>();

/** Brings the colour's row into the lists that hold it — scrolled to and drawn — so `[data-colour=…]` is in the page. */
export function revealRow(id: string) {
  for (const reveal of lists) reveal(id);
}

/**
 * A long list (a catalogue of 2,400 floss) drawn only where it's seen: the rows in view and a few around it, the rest
 * stood for by the list's padding, so the scrollbar and the page are as if every row was there. Every row has the
 * same height (a gallery's cards too), read from the rows drawn; the list scrolls in its own box or with the page.
 *
 * `look`: what changes the rows' size or columns (the view), measured again before it's painted.
 * Gives the items to draw ([from, to)), the list's padding, the columns, and `reveal(index)`: scrolled to, drawn at once.
 */
export function useWindowed(list: RefObject<HTMLElement | null>, ids: readonly string[], look: string) {
  const count = ids.length;
  const [grid, setGrid] = useState<Grid | null>(null);
  const [range, setRange] = useState<[number, number]>([0, Math.min(count, FIRST)]);

  /** Measures the drawn rows again, and draws what's in view. */
  const update = useEffectEvent(() => {
    const el = list.current;
    if (!el) return;
    const g = measure(el) ?? grid;
    if (g?.cols !== grid?.cols || g?.pitch !== grid?.pitch) setGrid(g);
    if (!g) return;
    const next = inView(el, g, count);
    if (next[0] !== range[0] || next[1] !== range[1]) setRange(next);
  });

  // before the first paint, and again for other items or another look (a gallery's columns); then scrolled, resized
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const scroller = scrollerOf(el), on = () => update();
    on();
    scroller.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    const seen = new ResizeObserver(on);
    seen.observe(el);
    if (!(scroller instanceof Window)) seen.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      seen.disconnect();
    };
  }, [list, ids, look]);

  /** Scrolls to the item (as little as it takes) and draws it at once. */
  const reveal = (index: number) => {
    const el = list.current;
    if (!el || !grid || index < 0 || index >= count) return;
    const scale = scaleOf(el), step = grid.pitch * scale, top = rowsTop(el) + Math.floor(index / grid.cols) * step, bottom = top + step;
    const scroller = scrollerOf(el), view = viewOf(scroller);
    const by = top < view.top ? top - view.top : bottom > view.bottom ? bottom - view.bottom : 0;
    if (by) scroller.scrollBy({ top: by / scale });
    flushSync(() => setRange(inView(el, grid, count)));
  };

  // reachable from outside by the colour's id — the list as it is when asked
  const latest = useRef<(id: string) => void>(() => {});
  useLayoutEffect(() => {
    latest.current = (id: string) => reveal(ids.indexOf(id));
  });
  useEffect(() => {
    const byId = (id: string) => latest.current(id);
    lists.add(byId);
    return () => void lists.delete(byId);
  }, []);

  const from = grid ? Math.min(range[0], count) : 0, to = grid ? Math.min(range[1], count) : Math.min(count, FIRST);
  const cols = grid?.cols ?? 1, rows = Math.ceil(count / cols);
  const padding = grid ? { paddingTop: (from / cols) * grid.pitch, paddingBottom: (rows - Math.ceil(to / cols)) * grid.pitch } : undefined;
  return { from, to, cols, padding, reveal };
}
