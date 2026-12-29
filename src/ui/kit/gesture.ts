"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";

/*
 * What a finger does, for the parts that follow it: SwipeRow, SwipePanes, PullToRefresh, a sheet pulled down, − and + held,
 * the bars that go away while the page is read. The sums are plain functions, tested in gesture.test.ts. Every one of them
 * is only a shorter way: a button does the same.
 */

/** Less than this is a tap with an unsteady finger, px. */
const SLOP = 10;
/** Of the way: let go past it, it happens. */
const PART = 0.4;
/** px in a ms: faster is a throw. */
const THROW = 0.5;
/** A throw shorter than this is a twitch, px. */
const TWITCH = 24;
/** How wide "all the way" is taken to be on a tablet: a phone's width. */
const REACH = 412;
/** A press this long is a long one, ms. */
const LONG = 450;

export type Axis = "x" | "y";

/** Which way it goes; null: not known yet. Sideways only when clearly so, so that the page still scrolls under a slanted finger. */
export function axisOf(dx: number, dy: number): Axis | null {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (Math.max(x, y) < SLOP) return null;
  return x > y * 1.5 ? "x" : "y";
}

/** Let go `distance` along a way of `size`, at `velocity` (px/ms, along the same way): does it happen, or go back? */
export function shouldCommit(distance: number, size: number, velocity: number): boolean {
  if (size <= 0 || velocity < -THROW) return false;
  return distance > size * PART || (velocity > THROW && distance > TWITCH);
}

export interface Point { at: number; t: number }
/** px in a ms over the last tenth of a second: how it began doesn't count. */
export function speedOf(points: readonly Point[]): number {
  const last = points.at(-1);
  if (!last) return 0;
  const first = points.find((p) => p.t >= last.t - 100)!;
  return last.t > first.t ? (last.at - first.at) / (last.t - first.t) : 0;
}

/**
 * A row let go `dx` from its place. `start`, `end`: how wide its buttons are at the left and at the right (0: none).
 * `run`: pulled right all the way, the one action there is done. To the left there are several: it only opens.
 */
export function settle(dx: number, velocity: number, { width, start, end }: { width: number; start: number; end: number }): "shut" | "start" | "end" | "run" {
  if (dx > 0 && start) {
    if (velocity >= -THROW && dx > Math.min(width, REACH) * PART) return "run";
    return shouldCommit(dx, start, velocity) ? "start" : "shut";
  }
  return dx < 0 && shouldCommit(-dx, end, -velocity) ? "end" : "shut";
}

/** Pulled past where it goes: it follows less and less, up to `max`. */
export const resist = (distance: number, max: number) => (distance > 0 ? max * (1 - Math.exp(-distance / max)) : 0);

/** − or + held: when it begins to repeat, how often, and how it gets faster, ms. */
export const HOLD = { after: 400, every: 120, fast: 40, fastAfter: 1500 } as const;
/** Till the next step, `going` ms after the first repeat. */
export const stepWait = (going: number) => Math.max(HOLD.fast, HOLD.every - ((HOLD.every - HOLD.fast) * going) / HOLD.fastAfter);

export interface ScrollSeen { top: number; /** Where it last turned. */ turn: number; /** The bars are out of the way. */ away: boolean }
/** The page is at `top` now, of `max`: down by 8 px and the bars go, up by 8 and they are back; at the top they always are. */
export function scrolled(seen: ScrollSeen, top: number, max: number): ScrollSeen {
  const at = Math.min(Math.max(0, top), Math.max(0, max)); // an end that bounces isn't a way back
  if (at === 0) return { top: 0, turn: 0, away: false };
  const turn = seen.away ? Math.max(seen.turn, at) : Math.min(seen.turn, at);
  const turned = Math.abs(at - turn) >= 8;
  return { top: at, turn: turned ? at : turn, away: turned ? !seen.away : seen.away };
}

/** What has a hold or a slide of its own (− and +, an amount), and the fields: the row under them leaves the finger to them. */
const OWN = "[data-own-touch], input, textarea, [role=combobox]";

/** A short answer in the hand, where the phone can. */
export const buzz = () => void navigator.vibrate?.(10);

interface DragHandlers {
  /** It goes this way: from here on it is followed. */
  onStart?: () => void;
  /** How far from where it began, px. */
  onMove: (distance: number) => void;
  /** Let go. `velocity`: px/ms. The browser took the finger (a call, a scroll): `null`. */
  onEnd: (distance: number, velocity: number | null) => void;
  /** Held in place. */
  onHold?: () => void;
}

/**
 * Follows a finger along one axis; the other one stays the page's (give the element `touch-action`: `pan-y` for "x", `none`
 * for "y"). Spread what it returns on the element. The click that ends a drag or a long press does nothing. What opens over
 * the page from inside the element is not a part of it.
 */
export function useDrag(axis: Axis, handlers: DragHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return useMemo(() => {
    /** The press now, or the last one. `done`: it was more than a tap, so its click does nothing. */
    const p = { id: null as number | null, press: 0, x: 0, y: 0, going: false, done: false, points: [] as Point[] };
    const place = (e: PointerEvent) => (axis === "x" ? e.clientX : e.clientY);
    const far = (e: PointerEvent) => place(e) - (axis === "x" ? p.x : p.y);
    const inside = (e: MouseEvent) => e.currentTarget.contains(e.target as Node) && !(e.target as Element).closest(OWN);
    const hold = () => {
      clearTimeout(timer.current);
      if (p.done || p.going || !latest.current.onHold) return;
      p.done = p.id !== null;
      buzz();
      latest.current.onHold();
    };
    const end = (e: PointerEvent, taken: boolean) => {
      if (e.pointerId !== p.id) return;
      clearTimeout(timer.current);
      p.id = null;
      // its click comes right after, if at all
      const press = p.press;
      setTimeout(() => {
        if (p.press === press) p.done = false;
      }, 100);
      if (!p.going) return;
      p.going = false;
      p.points.push({ at: place(e), t: e.timeStamp });
      latest.current.onEnd(far(e), taken ? null : speedOf(p.points));
    };
    return {
      onPointerDown: (e: PointerEvent) => {
        if (p.id !== null || e.button !== 0 || !inside(e)) return;
        Object.assign(p, { id: e.pointerId, press: p.press + 1, x: e.clientX, y: e.clientY, going: false, done: false, points: [] });
        clearTimeout(timer.current);
        if (latest.current.onHold) timer.current = setTimeout(hold, LONG);
      },
      onPointerMove: (e: PointerEvent) => {
        if (e.pointerId !== p.id || (p.done && !p.going)) return; // held already
        if (!p.going) {
          const way = axisOf(e.clientX - p.x, e.clientY - p.y);
          if (!way) return;
          clearTimeout(timer.current);
          if (way !== axis) return void (p.id = null);
          // from here, so that it doesn't jump by what it took to know
          Object.assign(p, { going: true, done: true, x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture(e.pointerId);
          latest.current.onStart?.();
        }
        p.points.push({ at: place(e), t: e.timeStamp });
        latest.current.onMove(far(e));
      },
      onPointerUp: (e: PointerEvent) => end(e, false),
      onPointerCancel: (e: PointerEvent) => end(e, true),
      onClickCapture: (e: MouseEvent) => {
        if (!p.done) return;
        p.done = false;
        e.preventDefault();
        e.stopPropagation();
      },
      // Android's own long press, which may come before ours; a right-click of a mouse
      onContextMenuCapture: (e: MouseEvent) => {
        if (!latest.current.onHold || !inside(e)) return;
        e.preventDefault();
        e.stopPropagation();
        hold();
      },
      // a link or a picture held and moved would be dragged by the browser
      onDragStart: (e: MouseEvent) => e.preventDefault(),
    };
  }, [axis]);
}

/**
 * A button held repeats, faster and faster; a tap stays its own `onClick`. `step` says false when there is nowhere further.
 * null: the button isn't one to hold (a laptop's).
 */
export function useHoldRepeat(step: (() => boolean) | null) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const on = step !== null;
  return useMemo(() => {
    if (!on) return {};
    let repeated = false;
    return {
      "data-own-touch": "",
      onPointerDown: (e: PointerEvent) => {
        if (e.button !== 0) return;
        stop.current?.();
        repeated = false;
        let timer = setTimeout(() => {
          const from = performance.now();
          const go = () => {
            repeated = true;
            if (latest.current?.()) timer = setTimeout(go, stepWait(performance.now() - from));
          };
          go();
        }, HOLD.after);
        // of the window: a button that is off by now says nothing
        const end = () => {
          clearTimeout(timer);
          window.removeEventListener("pointerup", end);
          window.removeEventListener("pointercancel", end);
          stop.current = null;
          setTimeout(() => (repeated = false), 100);
        };
        stop.current = end;
        window.addEventListener("pointerup", end);
        window.addEventListener("pointercancel", end);
      },
      onClickCapture: (e: MouseEvent) => {
        if (!repeated) return;
        repeated = false;
        e.preventDefault();
        e.stopPropagation();
      },
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
    };
  }, [on]);
}

/** A finger is held this long before it slides, ms: sooner it scrolls the page. */
const SLIDE_AFTER = 140;

/**
 * Pressed and slid to a choice, let go to take it. A mouse begins at once, a finger after a moment. `onTap`: let go where it
 * was pressed, nothing chosen (`onEnd` says whether something was); a keyboard's or a reader's press is a tap too.
 */
export function useSlide(handlers: { onStart: (el: HTMLElement) => void; onMove: (x: number, y: number) => void; /** True: it took what it slid to. */ onEnd: () => boolean; onCancel: () => void; onTap: () => void }) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  return useMemo(() => {
    const p = { id: null as number | null, x: 0, y: 0, live: false, timer: undefined as ReturnType<typeof setTimeout> | undefined };
    // the page stays where it is under a finger that slides here
    const still = (e: TouchEvent) => p.live && e.cancelable && e.preventDefault();
    const end = () => {
      clearTimeout(p.timer);
      Object.assign(p, { id: null, live: false });
      document.removeEventListener("touchmove", still);
      stop.current = null;
    };
    return {
      "data-own-touch": "",
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (p.id !== null || e.button !== 0) return;
        const el = e.currentTarget, id = e.pointerId;
        Object.assign(p, { id, x: e.clientX, y: e.clientY });
        const start = () => {
          p.live = true;
          el.setPointerCapture(id);
          latest.current.onStart(el);
        };
        document.addEventListener("touchmove", still, { passive: false });
        stop.current = end;
        if (e.pointerType === "touch") p.timer = setTimeout(() => {
          buzz();
          start();
        }, SLIDE_AFTER);
        else start();
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        if (e.pointerId !== p.id) return;
        if (p.live) latest.current.onMove(e.clientX, e.clientY);
        else if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLOP) end();
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (e.pointerId !== p.id) return;
        const live = p.live;
        end();
        if (!live || !latest.current.onEnd()) latest.current.onTap();
      },
      onPointerCancel: (e: PointerEvent<HTMLElement>) => {
        if (e.pointerId !== p.id) return;
        end();
        latest.current.onCancel();
      },
      // the pointer's own click has been answered
      onClick: (e: MouseEvent) => {
        if (e.detail === 0) latest.current.onTap();
      },
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
    };
  }, []);
}

/** Whether the bars are out of the way of what is read (`hidden` of TopBar and BottomNav): `scroller` was scrolled down, and not back up. */
export function useScrollAway(scroller: RefObject<HTMLElement | null>): boolean {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let seen: ScrollSeen = { top: el.scrollTop, turn: el.scrollTop, away: false };
    const on = () => {
      seen = scrolled(seen, el.scrollTop, el.scrollHeight - el.clientHeight);
      setAway(seen.away);
    };
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, [scroller]);
  return away;
}
