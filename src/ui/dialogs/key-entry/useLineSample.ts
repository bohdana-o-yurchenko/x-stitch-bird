"use client";

import { useLayoutEffect, useRef } from "react";
import { drawLineStyleSample } from "@/render/keyIcon";
import { useEditor } from "../../hooks/editor";

/** A canvas with a line style drawn on it, `w` × `h`. */
export function useLineSample(sym: string, w: number, h: number) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ed = useEditor();
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // drawn in the surrounding text colour, so it shows in the dark theme too (ed.theme changes with the theme)
    drawLineStyleSample(g, sym, w, h, getComputedStyle(c).color);
  }, [sym, w, h, ed.theme]);
  return ref;
}
