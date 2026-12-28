"use client";

import { useLayoutEffect, useRef } from "react";
import type { Rect } from "@/core/pattern/types";
import { useEditor, useEditorState } from "../hooks/editor";

/** A bar's height and its distance from the block it's about. */
const BAR = 46, GAP = 8;

/**
 * Where a bar about a block of the chart stands: just above it on screen, or below when there's no room over it;
 * centred on it, but always whole inside the chart area — never under the side panel. It follows panning and zooming.
 */
export function useByBlock(block: Rect | null) {
  const ed = useEditor();
  const bar = useRef<HTMLDivElement>(null);
  // without a block nothing moves it: panning and zooming don't redraw it at all
  useEditorState((st) => (block ? st.viewport : null));
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || el.dataset.x === undefined) return;
    const want = Number(el.dataset.x), half = el.offsetWidth / 2;
    el.style.left = `${Math.max(half + GAP, Math.min(ed.viewport.width - half - GAP, want))}px`;
  });
  if (!block) return { bar, x: 0, top: 0, above: true };
  const head = ed.viewport.toScreen({ x: block.x + block.w / 2, y: block.y }), foot = ed.viewport.toScreen({ x: 0, y: block.y + block.h }).y;
  const above = head.y - GAP - BAR >= GAP;
  return { bar, x: head.x, top: above ? head.y - GAP : Math.max(GAP, Math.min(foot + GAP, ed.viewport.height - BAR - GAP)), above };
}
