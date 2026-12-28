/*
 * The two things over the chart that move (redesign-style §1.7): the view, when a button moved it, and the ring that
 * closes in on the cell one is taken to. What is drawn, erased or changed is there at once.
 */
import type { Viewport } from "./ChartRenderer";

/**
 * The view `p` of the way from one place to another, eased out. Zoom and pan change in step, so the point a zoom turns
 * about stays still all the way.
 */
export function glideAt(from: Viewport, to: Viewport, p: number): Viewport {
  if (p >= 1) return to;
  const k = 1 - (1 - Math.max(0, p)) ** 3, mix = (a: number, b: number) => a + (b - a) * k;
  return { zoom: mix(from.zoom, to.zoom), offX: mix(from.offX, to.offX), offY: mix(from.offY, to.offY) };
}

/**
 * The ring `age` ms after one was taken to a cell, of `ms` in all: how far around the cell it still is (in cells) and how
 * strong; null once closed — and where there's no time to close in (reduced motion).
 */
export function ringAt(age: number, ms: number): { gap: number; alpha: number } | null {
  if (ms < 16 || age < 0 || age >= ms) return null;
  const p = age / ms;
  return { gap: 3.6 * (1 - p), alpha: Math.min(1, p * 3, (1 - p) * 5) };
}
