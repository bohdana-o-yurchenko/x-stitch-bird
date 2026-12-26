"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import s from "./motion.module.css";

/** The motion set's classes: `motion.popIn`, `motion.riseOut`, `motion.flash`… What each is for: motion.module.css. */
export const motion = s;

/** The tokens' times (--dur-* of globals.css), in ms, for what a script moves. */
export const DUR = { fast: 120, base: 200, slow: 320, out: 160, chart: 140 } as const;
/** Under reduced motion what comes and goes only fades (--dur-in, --dur-out there). */
export const CALM = { in: 80, out: 60 } as const;
const EASE_OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Whether less motion was asked for: nothing travels then. */
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How long a thing takes to go, in ms: menus, dialogs, toasts, rows `out`; a panel (`sideOut`) and a sheet `base`. */
export function exitMs(step: "out" | "base" = "out") {
  if (typeof window === "undefined") return 0;
  return calm() ? CALM.out : DUR[step];
}

/**
 * Keeps a thing on screen while it goes: `shown` follows `open`, but stays true for the exit animation after `open`
 * turns false (`leaving` is true then — give it the "out" class). `step`: "base" for a panel from its edge.
 */
export function usePresence(open: boolean, step: "out" | "base" = "out") {
  const [shown, setShown] = useState(open);
  const [leaving, setLeaving] = useState(false);
  if (open && (!shown || leaving)) {
    setShown(true);
    setLeaving(false);
  }
  if (!open && shown && !leaving) setLeaving(true);
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => {
      setShown(false);
      setLeaving(false);
    }, exitMs(step));
    return () => clearTimeout(t);
  }, [leaving, step]);
  return { shown, leaving };
}

/**
 * Runs a change so that what moves on the page slides to its new place (a list row added, removed, moved): the
 * browser's view transition where there is one and motion is welcome; else at once.
 */
export async function smoothly(change: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { updateCallbackDone: Promise<void> } };
  if (!doc.startViewTransition || calm()) return change();
  await doc.startViewTransition(change).updateCallbackDone.catch(() => {});
}

/**
 * A list whose items play their exit before they go: the items now, plus those just removed (`leaving`) for the exit's
 * length. `key` names an item. `items` must keep its identity while it doesn't change (state, or useMemo).
 */
export function useLeavingList<T>(items: readonly T[], key: (item: T) => string | number): { item: T; leaving: boolean }[] {
  const [gone, setGone] = useState<{ item: T; at: number }[]>([]);
  const [prev, setPrev] = useState(items);
  if (prev !== items) {
    const now = new Set(items.map(key));
    const removed = prev.flatMap((item, at) => (now.has(key(item)) ? [] : [{ item, at }]));
    setPrev(items);
    if (removed.length) setGone((g) => [...g.filter((x) => !now.has(key(x.item))), ...removed]);
  }
  useEffect(() => {
    if (!gone.length) return;
    const t = setTimeout(() => setGone([]), exitMs());
    return () => clearTimeout(t);
  }, [gone]);
  const out: { item: T; leaving: boolean }[] = items.map((item) => ({ item, leaving: false }));
  for (const g of gone) out.splice(Math.min(g.at, out.length), 0, { item: g.item, leaving: true });
  return out;
}

/** Whether `smoothly` slides things here (a browser with view transitions, motion welcome). */
const canSlide = () => typeof document !== "undefined" && "startViewTransition" in document && !calm();

/**
 * A list whose rows slide to their new places when rows come, go or move (a row going from one section to another):
 * while its keys change, the rows shown last stay, and the new ones come in a view transition. Give each row
 * `style={{ viewTransitionName: transitionName(…) }}`. Without view transitions: at once.
 */
export function useSlidingList<T>(items: readonly T[], key: (item: T) => string): readonly T[] {
  const keys = items.map(key).join("\n");
  const [shownKeys, setShownKeys] = useState(keys);
  const last = useRef(items);
  const settled = keys === shownKeys || !canSlide();
  useLayoutEffect(() => {
    if (settled) last.current = items;
  });
  useEffect(() => {
    if (keys === shownKeys || !canSlide()) return;
    void smoothly(() => flushSync(() => setShownKeys(keys)));
  }, [keys, shownKeys]);
  // eslint-disable-next-line react-hooks/refs -- the rows as last painted, kept only for the moment before the transition
  return settled ? items : last.current;
}

/** A `view-transition-name` from any id (one per element on the page). */
export const transitionName = (id: string) => `vt-${id.replace(/[^a-zA-Z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`)}`;

/** A place and a size on the screen. */
export interface Box { left: number; top: number; width: number; height: number }

/**
 * The way of the tint from one item (`from`) to another (`to`): its keyframes. `tint` is its own size on `to` (it may be
 * inset): it changes by as much as the items differ.
 */
export function glideFrames(from: Box, to: Box, tint: { width: number; height: number }): Keyframe[] {
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  return [
    { opacity: 1, transform: `translate(${px(from.left - to.left)}, ${px(from.top - to.top)})`, width: px(tint.width + from.width - to.width), height: px(tint.height + from.height - to.height) },
    { opacity: 1, transform: "translate(0px, 0px)", width: px(tint.width), height: px(tint.height) },
  ];
}

const CHOSEN = '[aria-checked="true"], [aria-selected="true"], [aria-pressed="true"], [aria-current]:not([aria-current="false"])';

/**
 * One of several was chosen: the tint goes to it from the one before and takes its size, under the words. `group` holds
 * them (class `motion.glide`), each has `motion.tint`; the chosen one is known by its aria attribute. Pressed again
 * halfway, it goes on from where it is. From far away, from none, or under reduced motion it only fades in.
 */
export function useGlide(group: RefObject<HTMLElement | null>, { chosen = CHOSEN, pseudo = "::after" }: { chosen?: string; pseudo?: "::after" | "::before" } = {}) {
  /** undefined: not drawn yet — a page opens with the tint in its place. */
  const last = useRef<HTMLElement | null | undefined>(undefined);
  const going = useRef<{ run: Animation; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const before = last.current, now = group.current?.querySelector<HTMLElement>(chosen) ?? null;
    if (now === before) return;
    last.current = now;
    let from: Box | null = null;
    if (before?.isConnected) {
      const { left, top, width, height } = before.getBoundingClientRect();
      from = { left, top, width, height };
      const g = going.current;
      if (g?.run.playState === "running") {
        const c = getComputedStyle(before, pseudo), way = new DOMMatrix(c.transform);
        from = { left: left + way.m41, top: top + way.m42, width: width + parseFloat(c.width) - g.width, height: height + parseFloat(c.height) - g.height };
      }
    }
    going.current?.run.cancel();
    going.current = null;
    if (!now || before === undefined) return;
    const to = now.getBoundingClientRect(), c = getComputedStyle(now, pseudo);
    const tint = { width: parseFloat(c.width), height: parseFloat(c.height) };
    const travels = from && !calm() && Math.abs(from.top - to.top) < window.innerHeight * 0.6;
    const run = now.animate(travels ? glideFrames(from!, to, tint) : [{ opacity: 0 }, { opacity: 1 }], { pseudoElement: pseudo, duration: calm() ? CALM.in : DUR.base, easing: EASE_OUT });
    if (travels) going.current = { run, ...tint };
  });
}

/**
 * A ground (a card, a panel) that has more or less in it goes to its new height, and what is below moves with it. For
 * the component that draws the ground: its content changes when it does. What unfolds is `motion.unfold`.
 */
export function useGrowing(ground: RefObject<HTMLElement | null>) {
  const last = useRef<number | null>(null);
  const going = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const el = ground.current;
    if (!el) {
      last.current = null;
      return;
    }
    const run = going.current?.playState === "running" ? going.current : null;
    const from = run ? el.getBoundingClientRect().height : last.current;
    const at = run?.currentTime ?? null;
    run?.cancel(); // its own height is what it goes to
    const to = el.getBoundingClientRect().height;
    if (run && to === last.current) {
      run.play();
      run.currentTime = at;
      return;
    }
    last.current = to;
    if (from === null || calm() || Math.abs(from - to) < 1.5) return;
    going.current = el.animate([{ height: `${from}px`, overflow: "clip" }, { height: `${to}px`, overflow: "clip" }], { duration: DUR.slow, easing: EASE_OUT });
  });
}
