"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** The window the parts scroll in: this one, or on touch the frame's (same origin). */
const boardWindow = (frame: RefObject<HTMLIFrameElement | null>, touch: boolean) => (touch ? frame.current?.contentWindow ?? null : window);

/**
 * The contents against the board: which part is in view, and a jump to one. A jump made while one part is alone, or
 * while the frame is loading, waits till its board is there.
 */
export function useContents({ touch, part, look, showAll }: { touch: boolean; part: string | null; look: string; showAll: () => void }) {
  const bar = useRef<HTMLElement>(null), frame = useRef<HTMLIFrameElement>(null), wanted = useRef<string | null>(null);
  const [barHeight, setBarHeight] = useState(0), [current, setCurrent] = useState<string | null>(null), [jumps, setJumps] = useState(0);

  useLayoutEffect(() => {
    const measure = () => setBarHeight(bar.current?.offsetHeight ?? 0);
    measure();
    const seen = new ResizeObserver(measure);
    if (bar.current) seen.observe(bar.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    let wait = 0, seeking = 0;
    let win: Window | null = null;
    // under the bar; a frame has none of its own
    const line = () => (touch ? 0 : bar.current?.offsetHeight ?? 0);
    const mark = () => {
      wait = 0;
      const all = [...(win?.document.querySelectorAll<HTMLElement>("[data-part]") ?? [])];
      setCurrent(all.find((el) => el.getBoundingClientRect().bottom > line() + 1)?.dataset.part ?? null);
    };
    const scrolled = () => { wait ||= requestAnimationFrame(mark); };
    const seek = () => {
      const next = boardWindow(frame, touch);
      if (!next?.document.querySelector('[data-testid="parts"][data-ready]')) {
        seeking = requestAnimationFrame(seek);
        return;
      }
      win = next;
      win.addEventListener("scroll", scrolled, { passive: true });
      const el = wanted.current && win.document.querySelector(`[data-part="${wanted.current}"]`);
      if (el) {
        wanted.current = null;
        win.scrollTo({ top: el.getBoundingClientRect().top + win.scrollY - line(), behavior: "instant" });
        if (touch) frame.current!.scrollIntoView({ block: "nearest" });
      }
      mark();
    };
    seeking = requestAnimationFrame(seek);
    return () => {
      cancelAnimationFrame(seeking);
      cancelAnimationFrame(wait);
      win?.removeEventListener("scroll", scrolled);
    };
    // `look` reloads the frame on touch
  }, [touch, part, look, jumps]);

  const jump = (name: string) => {
    wanted.current = name;
    if (part) showAll();
    setJumps((n) => n + 1);
  };
  return { bar, frame, barHeight, current, jump };
}
