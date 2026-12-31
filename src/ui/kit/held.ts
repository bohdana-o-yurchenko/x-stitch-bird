"use client";

import { useCallback, type RefCallback } from "react";
import { calm, DUR, EASE, play } from "./motion";
import { placeOf, still } from "./still";

/*
 * What stands round a button only while it is held (the columns of an amount): it opens out of the button and folds back into it
 * once, in one piece. Let go, the button itself does not move: it shows what was chosen already.
 */

/**
 * The `ref` of all that floats; its `transform-origin` is the button's middle. Gone, a still picture of it folds: it doesn't
 * change with what was chosen.
 */
export function useHeldGround<T extends HTMLElement = HTMLDivElement>(): RefCallback<T> {
  return useCallback((el: T | null) => {
    if (!el || calm()) return;
    play(el, [{ opacity: 0, transform: "scale(0.8, 0.5)" }, {}], DUR.fast);
    return () => {
      const place = placeOf(el);
      if (place) queueMicrotask(() => {
        // still there: React only looked twice (StrictMode)
        if (el.isConnected || !still(el, place)) return;
        const end = () => el.remove();
        play(el, [{}, { opacity: 0, transform: "scale(0.8, 0.15)" }], DUR.out, { easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }).finished.then(end, end);
      });
    };
  }, []);
}

/** The `ref` of a part of it that reaches out farther, away from the button: `up` or `down`. */
export function useReach<T extends HTMLElement = HTMLDivElement>(side: "up" | "down"): RefCallback<T> {
  return useCallback((el: T | null) => {
    if (el && !calm()) play(el, [{ clipPath: side === "up" ? "inset(100% 0 0)" : "inset(0 0 100%)" }, { clipPath: "inset(0)" }], DUR.fast * 1.5);
  }, [side]);
}

/** Pressed, not held: only the button answers. `scale`, so a transform of its own stays. */
export function answer(el: Element) {
  if (!calm()) play(el, [{ scale: 1 }, { scale: 1.09, offset: 0.4 }, { scale: 1 }], DUR.base * 1.2, { easing: EASE.out, fill: "none" });
}
