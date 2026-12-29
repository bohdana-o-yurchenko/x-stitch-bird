"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type RefCallback, type RefObject } from "react";
import { calm, CALM, DUR, EASE, play, WAY } from "./motion";
import { pressed } from "./press";
import { placeOf, still } from "./still";

/*
 * All that opens, in one order: the ground first, out of what was pressed; then what is in it, one after another. Closed: what
 * is in it goes first, then the ground, back to what opened it, which gives a little. The page is free at the press: what is
 * seen leaving is a still picture. Halfway, each goes on from where it is.
 */

/** pop: by its button · rise: from below (a toast; a dialog without a button) · left, right: a panel out of its edge · sheet. */
export type GroundKind = "pop" | "rise" | "left" | "right" | "sheet";

const EDGE_OUT = "cubic-bezier(0.6, 0, 0.8, 0.3)";
const edge = (kind: GroundKind) => (kind === "left" ? -1 : 1);
/** Where it comes from. */
const from = (kind: GroundKind) =>
  kind === "pop" ? `scale(${WAY.popX}, ${WAY.popY})` : kind === "rise" ? `translateY(${WAY.rise}px)` : kind === "sheet" ? "translateY(100%)" : `translateX(${edge(kind) * 100}%)`;
/** A panel and a sheet come from their edge, not out of nothing. */
const seeThrough = (kind: GroundKind) => kind === "pop" || kind === "rise";
/** How long it takes to go, ms. */
export const outMs = (kind: GroundKind) => (calm() ? CALM.out : seeThrough(kind) ? DUR.out : DUR.base);

/** What stands in it, one under another: a box round a single thing is opened up. */
export function partsOf(ground: Element): HTMLElement[] {
  const list = (el: Element): HTMLElement[] => [...el.children].flatMap((c) => (getComputedStyle(c).display === "contents" ? list(c) : c instanceof HTMLElement && c.offsetHeight ? [c] : []));
  let parts = list(ground);
  for (let i = 0; parts.length === 1 && i < 5 && !parts[0]!.matches("p, button, a, h1, h2, h3, li, input"); i++) {
    const inner = list(parts[0]!);
    if (!inner.length) break;
    parts = inner;
  }
  return parts;
}

/** `parts` come after their ground, one after another, 30 ms apart; a long list isn't longer to wait for: `within` ms in all. */
export function follow(parts: readonly HTMLElement[], way: string, ms: number, within = 180) {
  if (calm()) return;
  const few = parts.slice(0, 30), step = Math.min(WAY.step, within / Math.max(1, few.length - 1));
  few.forEach((p, i) => {
    const delay = ms * 0.2 + i * step;
    play(p, [{ opacity: 0, transform: way }, {}], ms * 0.75, { delay });
    // a menu's line: its sign grows in
    const sign = p.matches("[role^=menuitem]") && p.querySelector(":scope > svg:first-child");
    if (sign) play(sign, [{ transform: `scale(${WAY.sign})` }, {}], ms, { delay, easing: EASE.snap });
  });
}

/** What opened it takes it back: it gives a little. `scale`, so a transform of its own stays. */
export function takesBack(el: Element, delay: number) {
  if (!calm() && el.isConnected) play(el, [{ scale: 1, easing: EASE.out }, { scale: WAY.press, offset: 0.16, easing: EASE.press }, { scale: 1 }], DUR.base * 1.2, { delay, fill: "none" });
}

/** The point of `box` next to the middle of what opened it: it grows from there. */
export function cornerBy(box: DOMRect, opener: DOMRect | undefined): string {
  if (!opener) return "50% 0%";
  const at = (v: number, a: number, size: number) => Math.round(Math.max(0, Math.min(100, ((v - a) / (size || 1)) * 100)));
  return `${at(opener.left + opener.width / 2, box.left, box.width)}% ${at(opener.top + opener.height / 2, box.top, box.height)}%`;
}

/** Nothing in it shows a scroll bar for the moment its lines are on their way. */
function noBar(el: HTMLElement, ms: number) {
  if (getComputedStyle(el).overflowY === "auto" && el.scrollHeight <= el.clientHeight) play(el, [{ overflow: "hidden" }, { overflow: "hidden" }], ms, { fill: "none" });
}

/** It opens. `at`: how a picture of it that was still leaving looks now — it goes on from there. */
export function comeIn(el: HTMLElement, kind: GroundKind, opener?: Element | null, at?: Keyframe | null) {
  if (calm()) return void play(el, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" });
  const slow = kind === "pop" ? DUR.base : DUR.slow, box = el.getBoundingClientRect();
  const corner = kind === "pop" ? cornerBy(box, opener?.getBoundingClientRect()) : null;
  if (corner) el.style.transformOrigin = corner;
  const parts = partsOf(el);
  noBar(el, slow + 200);
  const start = at ?? { transform: from(kind), ...(seeThrough(kind) && { opacity: 0 }) };
  // whole after a third of the way: what is under it never shows through its lines
  play(el, seeThrough(kind) ? [start, { opacity: 1, offset: kind === "pop" ? 0.3 : 0.4 }, {}] : [start, {}], slow);
  if (at) return;
  if (kind === "pop") follow(parts, `translateY(${(corner!.endsWith(" 0%") || parseFloat(corner!.split(" ")[1]!) <= 50 ? -0.7 : 0.7) * WAY.part}px)`, DUR.base, 90);
  else if (kind === "rise") follow(parts, `translateY(${0.9 * WAY.part}px)`, DUR.slow);
  else if (kind === "sheet") follow(parts, `translateY(${1.6 * WAY.part}px)`, DUR.slow);
  else follow(parts, `translateX(${edge(kind) * 2 * WAY.part}px)`, DUR.slow);
}

/** How it looks this moment, for what goes on from here. */
export const poseOf = (el: Element): Keyframe => {
  const c = getComputedStyle(el);
  return { opacity: c.opacity, transform: c.transform };
};

/** It closes: `el` is a still picture already. */
export function goOut(el: HTMLElement, kind: GroundKind, at: Keyframe): Animation {
  const ms = outMs(kind), hold = { fill: "forwards" as const };
  if (calm()) return play(el, [{}, { opacity: 0 }], ms, { easing: "linear", ...hold });
  const parts = partsOf(el).slice(0, 30);
  if (seeThrough(kind)) {
    parts.forEach((p) => play(p, [{}, { opacity: 0 }], ms * 0.5, { easing: "linear", ...hold }));
    // whole until its words are gone
    play(el, [{ opacity: at.opacity }, { opacity: at.opacity, offset: 0.5 }, { opacity: 0 }], ms, { easing: "linear", ...hold });
    return play(el, [{ transform: at.transform }, { transform: from(kind) }], ms, { easing: EASE["in-out"], ...hold });
  }
  const way = kind === "sheet" ? `translateY(${WAY.part}px)` : `translateX(${edge(kind) * 2 * WAY.part}px)`;
  parts.forEach((p) => play(p, [{}, { opacity: 0, transform: way }], ms * 0.6, { easing: "cubic-bezier(0.4, 0, 0.6, 1)", ...hold }));
  return play(el, [{ transform: at.transform }, { transform: from(kind) }], ms, { easing: EDGE_OUT, ...hold });
}

/**
 * The `ref` of what opens and closes (a menu, a pop-up, a toast, a panel over the page): it comes when it is first drawn and
 * leaves when it is no longer, by itself. `opener`: the button it grows from and goes back into. `flow`: it stands in the flow of
 * others (a toast): leaving, it takes no room. `off`: just there (a panel that isn't over the page). Returns that ref, and the thing itself.
 */
export function useGround<T extends HTMLElement = HTMLDivElement>(kind: GroundKind, { opener, flow, off }: { opener?: RefObject<Element | null>; flow?: boolean; off?: boolean } = {}): [RefCallback<T>, RefObject<T | null>] {
  const latest = useRef({ kind, off });
  useEffect(() => {
    latest.current = { kind, off };
  });
  /** The picture of the last one, while it leaves. */
  const leaving = useRef<HTMLElement | null>(null);
  const box = useRef<T>(null);
  const ref = useCallback((el: T | null) => {
    box.current = el;
    if (!el) return;
    const was = leaving.current?.isConnected ? leaving.current : null;
    if (!off) comeIn(el, kind, opener?.current, was && poseOf(was));
    was?.remove();
    return () => {
      const { kind, off } = latest.current, place = placeOf(el), pose = poseOf(el), pin = flow ? el.getBoundingClientRect() : undefined;
      box.current = null;
      if (off || !place) return;
      const button = opener?.current;
      queueMicrotask(() => {
        // still there: React only looked twice (StrictMode)
        if (el.isConnected || !still(el, place, pin)) return;
        leaving.current = el;
        const run = goOut(el, kind, pose), end = () => el.remove();
        run.finished.then(end, end);
        // closed by a press on that very button: it gave already
        if (button && pressed()?.el !== button) takesBack(button, outMs(kind) * 0.7);
      });
    };
    // the ways are fixed for its life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, box];
}

/** The lines of a fold (`motion.unfold`) come from under its head as it opens; not when the page opens with it. */
export function useUnfold<T extends HTMLElement = HTMLDivElement>(open: boolean): RefObject<T | null> {
  const fold = useRef<T>(null), was = useRef(open);
  useLayoutEffect(() => {
    if (open === was.current) return;
    was.current = open;
    const inside = fold.current?.firstElementChild;
    if (open && inside) follow(partsOf(inside), `translateY(${-0.8 * WAY.part}px)`, DUR.slow);
  }, [open]);
  return fold;
}
