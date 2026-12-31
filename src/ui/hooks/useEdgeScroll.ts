"use client";

import { useEffect } from "react";
import { listScroller, listView } from "./listScroll";

/** The strip at the list's edges that scrolls it, and how much in a frame, px. */
const EDGE = 40, STEP = 9;

/**
 * While something is dragged in a list (`on`), it scrolls when held at the list's upper or lower edge. By our own hand:
 * Safari scrolls only the page by itself, not a box in it.
 */
export function useEdgeScroll(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let by = 0, frame = 0;
    const step = () => {
      const el = listScroller();
      if (!by || !el) return void (frame = 0);
      el.scrollTop += by;
      frame = requestAnimationFrame(step);
    };
    const over = (e: DragEvent) => {
      const v = listView();
      const inside = !!v && e.clientX >= v.left && e.clientX <= v.right && e.clientY >= v.top;
      by = !inside ? 0 : e.clientY < v.top + EDGE ? -STEP : e.clientY > v.bottom - EDGE ? STEP : 0;
      if (by && !frame) frame = requestAnimationFrame(step);
    };
    document.addEventListener("dragover", over, true);
    return () => {
      by = 0;
      cancelAnimationFrame(frame);
      document.removeEventListener("dragover", over, true);
    };
  }, [on]);
}
