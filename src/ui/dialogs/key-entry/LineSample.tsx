"use client";

import { useLineSample } from "./useLineSample";

/** A line style drawn, `w` × `h`. */
export function LineSample({ sym, w, h }: { sym: string; w: number; h: number }) {
  const ref = useLineSample(sym, w, h);
  return <canvas ref={ref} style={{ width: w, height: h, display: "block" }} />;
}
