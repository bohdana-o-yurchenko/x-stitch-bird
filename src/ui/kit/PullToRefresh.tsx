"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx";
import { useDevice } from "./device";
import { axisOf, buzz, resist } from "./gesture";
import { Spinner } from "./Spinner";
import s from "./pull.module.css";

/** Pulled so far, px, it runs when let go; the ring's place is as high (.slot). */
const ENOUGH = 64;
/** The ring stays at least so long, ms: an answer at once would only blink. */
const LEAST = 600;

/** What scrolls it. */
function scrollerOf(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return document.documentElement;
}

/**
 * On touch: at the top of the page, pulled down and let go, it runs `onRefresh` (sync now); the ring turns till that is done.
 * What is on the page goes down with the finger and back; its layout doesn't change. The same is a button elsewhere ("Sync now"
 * in the sync panel). What failed is said by who runs it. On a laptop: only the page.
 */
export function PullToRefresh({ onRefresh, label, children, className, testId }: {
  onRefresh: () => Promise<unknown>;
  /** Said by screen readers while it runs. */
  label: string;
  children: ReactNode;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const touch = useDevice() !== "laptop";
  const root = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const latest = useRef(onRefresh);
  useEffect(() => {
    latest.current = onRefresh;
  });
  useEffect(() => {
    const el = root.current;
    if (!touch || !el) return;
    const scroller = scrollerOf(el), before = scroller.style.overscrollBehaviorY;
    scroller.style.overscrollBehaviorY = "none"; // the browser's own pull (a reload, a stretched page) would come with it
    let from: { x: number; y: number } | null = null, pulling = false, busy = false, far = 0, gone = false;
    const place = (y: number, moving: boolean) => {
      far = y;
      if (!page.current) return;
      page.current.style.transition = moving ? "none" : "";
      page.current.style.transform = y ? `translateY(${y}px)` : "";
      el.toggleAttribute("data-pulled", y > 0);
    };
    const down = (e: TouchEvent) => {
      const t = e.touches[0]!;
      pulling = false;
      from = !busy && e.touches.length === 1 && scroller.scrollTop <= 0 && el.contains(e.target as Node) ? { x: t.clientX, y: t.clientY } : null;
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const t = e.touches[0]!;
      if (!pulling) {
        const way = axisOf(t.clientX - from.x, t.clientY - from.y);
        if (!way) return;
        if (way === "x" || t.clientY < from.y || scroller.scrollTop > 0) return void (from = null);
        pulling = true;
        from.y = t.clientY;
      }
      const was = far;
      place(resist(t.clientY - from.y, 120), true);
      if (was < ENOUGH && far >= ENOUGH) buzz();
    };
    const run = async () => {
      busy = true;
      setRunning(true);
      place(ENOUGH, false);
      // a failure is said by who runs it: here it only ends
      await Promise.all([latest.current().catch(() => {}), new Promise((r) => setTimeout(r, LEAST))]);
      busy = false;
      if (gone) return;
      setRunning(false);
      place(0, false);
    };
    const up = (e: TouchEvent) => {
      if (!from || !pulling) return void (from = null);
      from = null;
      if (e.type === "touchend" && far >= ENOUGH) void run();
      else place(0, false);
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    return () => {
      gone = true;
      scroller.style.overscrollBehaviorY = before;
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, [touch]);
  return (
    <div ref={root} className={cx(touch && s.root, className)} data-testid={testId}>
      {touch && <div className={s.slot}><Spinner label={running ? label : undefined} /></div>}
      <div ref={page} className={cx(touch && s.page)}>{children}</div>
    </div>
  );
}
