"use client";

import { useLayoutEffect, useRef } from "react";
import type { PaletteSlot } from "@/core/pattern/palette";
import type { ChartView } from "@/render/chart";
import { drawKeyIcon } from "@/render/keyIcon";
import { useEditor, useEditorState } from "../hooks/editor";

/** Canvas icon of a key entry in the current chart view (SPEC §7.1). */
export function KeyIcon({ slot, size = 30, view }: { slot: PaletteSlot; size?: number; view?: ChartView }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ed = useEditor();
  const current = useEditorState((st) => st.view);
  const fabric = useEditorState((st) => st.doc.fabric);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = Math.round(size * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawKeyIcon(g, slot, size, view ?? current, ed.theme, fabric);
  }, [slot, size, view, current, fabric, ed.theme]);
  return <canvas ref={ref} style={{ width: size, height: size, borderRadius: 5, border: "1px solid var(--edge)", flex: "none" }} />;
}
