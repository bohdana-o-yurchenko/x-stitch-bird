"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import s from "./motion.module.css";
import { typing } from "./press";
import { scrollerOf } from "./scroller";

/*
 * The motion set in a script (DESIGN.md, Motion): its times and curves, and the small helpers the others stand on.
 * What opens: ground.ts · rows: Moving.tsx · a step: Step.tsx · a number: Roll.tsx · the tint: here.
 */

/** The motion set's classes: `motion.fadeIn`, `motion.flash`, `motion.unfold`… What each is for: motion.module.css. */
export const motion = s;

/** The tokens' times (--dur-* of globals.css), in ms, for what a script moves. */
export const DUR = { press: 150, fast: 120, base: 230, slow: 380, out: 150, chart: 140 } as const;
/** Under reduced motion what comes and goes only fades (--dur-in, --dur-out there). */
export const CALM = { in: 80, out: 60 } as const;
/** The tokens' curves (--ease-*). snap: a little too far and back, for what is small. */
export const EASE = {
  out: "cubic-bezier(0.3, 0.8, 0.3, 1)",
  "in-out": "cubic-bezier(0.4, 0, 0.2, 1)",
  snap: "cubic-bezier(0.32, 1.36, 0.6, 1)",
  press: "cubic-bezier(0.3, 2.4, 0.5, 1)",
} as const;
/** The tokens' ways (--pop-*, --rise-by…): how far things come from. */
export const WAY = { popX: 0.86, popY: 0.46, sign: 0.5, rise: 36, slide: 64, part: 14, press: 0.95, step: 30 } as const;

/** Whether less motion was asked for: nothing travels then. */
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The one way a script moves a thing: at rest it holds nothing. */
export function play(el: Element, frames: Keyframe[], duration: number, o: KeyframeAnimationOptions = {}) {
  return el.animate(frames, { duration, easing: EASE.out, fill: "backwards", ...o });
}

/** `snap` for a way of `distance` px: 4 % too far on a short one, never more than 4 px on a long one. */
export const snapFor = (distance: number) => `cubic-bezier(0.32, ${Number((1 + 0.36 * Math.min(1, 90 / (distance || 1))).toFixed(3))}, 0.6, 1)`;

/** A place and a size on the screen. */
/** Not at its end yet. */
export const underWay = (a?: Animation | null): boolean => !!a && a.playState !== "finished" && a.playState !== "idle";

export interface Box { left: number; top: number; width: number; height: number }

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const cubicOut = (x: number) => 1 - (1 - x) ** 3, smoothstep = (x: number) => x * x * (3 - 2 * x);
const FRAMES = 24;

/**
 * The tint pulled from one item (`from`) to another (`to`) like a thread: its front end is there at 72 % of the time, the other
 * follows. `tint` is its own size on `to` (it may be inset): it changes by as much as the items differ.
 */
export function threadFrames(from: Box, to: Box, tint: { width: number; height: number }): Keyframe[] {
  /** One axis: from (d, a) to (0, b), where it starts and how long it is, at `front` and `end`. */
  const pull = (d: number, a: number, b: number, front: number, end: number): [number, number] => {
    const ahead = d + a / 2 < b / 2;
    const start = d * (1 - (ahead ? end : front)), stop = d + a + (b - d - a) * (ahead ? front : end);
    return [start, Math.max(1, stop - start)];
  };
  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    const p = i / FRAMES, front = cubicOut(Math.min(1, p / 0.72)), end = smoothstep(Math.max(0, (p - 0.1) / 0.9));
    const [x, width] = pull(from.left - to.left, tint.width + from.width - to.width, tint.width, front, end);
    const [y, height] = pull(from.top - to.top, tint.height + from.height - to.height, tint.height, front, end);
    return { opacity: 1, transform: `translate(${px(x)}, ${px(y)})`, width: px(width), height: px(height) };
  });
}

/** Whether it has become another since it was first shown (then the new one comes: `motion.signIn`, `draw`); a page opens with it as it is. */
export function useBecame(value: unknown): boolean {
  const [was, setWas] = useState(value), [became, setBecame] = useState(false);
  if (was !== value) {
    setWas(value);
    setBecame(true);
  }
  return became;
}

const CHOSEN = '[aria-checked="true"], [aria-selected="true"], [aria-pressed="true"], [aria-current]:not([aria-current="false"])';

/**
 * One of several was chosen: the tint is pulled to it from the one before and takes its size, under the words. `group` holds
 * them (class `motion.glide`), each has `motion.tint`; the chosen one is known by its aria attribute, or `chosen`. Pressed again
 * halfway, it goes on from where it is. From far away, from none, or under reduced motion it only fades in.
 */
export function useGlide(group: RefObject<HTMLElement | null>, { chosen = CHOSEN, pseudo = "::after" }: { chosen?: string; pseudo?: "::after" | "::before" } = {}) {
  /** The last chosen one and where it was; undefined: not drawn yet — a page opens with the tint in its place. */
  const last = useRef<{ el: HTMLElement; box: Box } | null | undefined>(undefined);
  const going = useRef<{ runs: Animation[]; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const before = last.current, now = [...(group.current?.querySelectorAll<HTMLElement>(chosen) ?? [])].find((el) => el.offsetWidth) ?? null;
    if (before !== undefined && now === (before?.el ?? null)) {
      if (now) before!.box = now.getBoundingClientRect();
      return;
    }
    let from: Box | null = null;
    if (before) {
      // still shown: where it is now (the page may have scrolled); gone, or hidden: where it was
      const box = before.el.isConnected && before.el.offsetWidth ? before.el.getBoundingClientRect() : before.box;
      from = { left: box.left, top: box.top, width: box.width, height: box.height };
      const g = going.current;
      if (underWay(g?.runs[0]) && g) {
        const c = getComputedStyle(before.el, pseudo), way = new DOMMatrix(c.transform);
        from = { left: box.left + way.m41, top: box.top + way.m42, width: box.width + parseFloat(c.width) - g.width, height: box.height + parseFloat(c.height) - g.height };
      }
    }
    going.current?.runs.forEach((r) => r.cancel());
    going.current = null;
    last.current = now && { el: now, box: now.getBoundingClientRect() };
    if (!now || before === undefined) return;
    const to = now.getBoundingClientRect(), c = getComputedStyle(now, pseudo);
    const tint = { width: parseFloat(c.width), height: parseFloat(c.height) };
    // from far, or from where it was scrolled out of sight: it is just there
    const box = scrollerOf(now), view = box === document.scrollingElement ? null : box.getBoundingClientRect();
    if (!from || calm() || Math.abs(from.top - to.top) >= window.innerHeight * 0.6 || (view && (from.top + from.height <= view.top || from.top >= view.bottom))) {
      play(now, [{ opacity: 0 }, { opacity: 1 }], calm() ? CALM.in : DUR.base, { pseudoElement: pseudo });
      return;
    }
    // the one before is let go at once: there is one thread
    const gone: Keyframe = { opacity: 0, transform: "scaleX(0)" };
    going.current = {
      runs: [
        play(now, threadFrames(from, to, tint), DUR.slow, { pseudoElement: pseudo, easing: "linear" }),
        // under the words of all it passes, also where a press made it a layer of its own
        play(now, [{ zIndex: -1 }, { zIndex: -1 }], DUR.slow),
        ...(before!.el.isConnected ? [play(before!.el, [gone, gone], DUR.slow, { pseudoElement: pseudo })] : []),
      ],
      ...tint,
    };
  });
}

/** Something in it takes its height by itself just now: a fold, a `Step`, a `Room`. */
export const unfolding = (el: Element) => el.getAnimations({ subtree: true }).some((a) => underWay(a) && ((a as CSSTransition).transitionProperty === "grid-template-rows" || (a.effect as KeyframeEffect).getKeyframes().some((k) => "height" in k)));

/**
 * A ground (a dialog) that has more or less in it goes to its new height, and what is below moves with it; `scrolls`: the part of
 * it that would show a scroll bar on the way. At once: while something is typed, when the window changes, and where a fold, a
 * `Step` or a `Room` in it does it already.
 */
export function useGrowing(ground: RefObject<HTMLElement | null>, scrolls?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ground.current;
    if (!el) return;
    const look = () => ({ height: el.offsetHeight, width: el.offsetWidth, view: `${window.innerHeight} ${window.visualViewport?.height}` });
    let last = look(), going: Animation | null = null;
    // what was last seen; a change of what is in it is known before that is painted
    const size = new ResizeObserver(() => {
      last = look();
    });
    const inside = new MutationObserver(() => {
      if (underWay(going)) going!.cancel();
      const now = look(), was = last;
      if (calm() || typing() || was.width !== now.width || was.view !== now.view || Math.abs(was.height - now.height) < 1.5 || unfolding(el)) return;
      going = play(el, [{ height: px(was.height) }, { height: px(now.height) }], DUR.slow);
      const part = scrolls?.current;
      if (part && part.scrollHeight - part.clientHeight <= Math.max(0, now.height - was.height) + 1) play(part, [{ overflow: "hidden" }, { overflow: "hidden" }], DUR.slow);
    });
    size.observe(el);
    inside.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
    return () => {
      size.disconnect();
      inside.disconnect();
    };
  }, [ground, scrolls]);
}
