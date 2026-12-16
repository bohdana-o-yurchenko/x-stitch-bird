"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import s from "./motion.module.css";

/** The motion set's classes (B65): `motion.popIn`, `motion.riseOut`, `motion.flash`… */
export const motion = s;

/** How long a thing takes to go (the tokens' --dur-fast), in ms: 0 under reduce motion. */
export function exitMs() {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  return 120;
}

/**
 * Keeps a thing on screen while it goes: `shown` follows `open`, but stays true for the exit animation after `open`
 * turns false (`leaving` is true then — give it the "out" class).
 */
export function usePresence(open: boolean) {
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
    }, exitMs());
    return () => clearTimeout(t);
  }, [leaving]);
  return { shown, leaving };
}

/**
 * Runs a change so that what moves on the page slides to its new place (a list row added, removed, moved): the
 * browser's view transition where there is one and motion is welcome; else at once.
 */
export async function smoothly(change: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { updateCallbackDone: Promise<void> } };
  if (!doc.startViewTransition || !exitMs()) return change();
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
    if (removed.length && exitMs()) setGone((g) => [...g.filter((x) => !now.has(key(x.item))), ...removed]);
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
const canSlide = () => typeof document !== "undefined" && "startViewTransition" in document && exitMs() > 0;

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
