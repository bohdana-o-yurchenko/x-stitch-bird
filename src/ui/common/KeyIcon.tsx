"use client";

import { useLayoutEffect, useRef } from "react";
import { clothColour } from "@/core/pattern/cloth";
import type { PaletteSlot } from "@/core/pattern/palette";
import type { PartialStitch } from "@/core/pattern/types";
import type { ChartView } from "@/render/chart";
import { drawKeyIcon } from "@/render/keyIcon";
import type { CanvasTheme } from "@/render/theme";
import { useEditor, useEditorState } from "../hooks/editor";
import { useChartCloth } from "../hooks/useChartCloth";
import s from "./keyIcon.module.css";

/** The one sample of a key entry, whatever its kind: a stitch, a line, a knot, a bead, a special stitch, on the design's fabric (SPEC §7.1). */
export function KeyIconView({ slot, part, size = 30, view, theme, fabric }: { slot: PaletteSlot; /** A part of a cross in its colour. */ part?: PartialStitch; size?: number; view: ChartView; theme: CanvasTheme; fabric: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = Math.round(size * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawKeyIcon(g, slot, size, view, theme, fabric, undefined, part);
  }, [slot, part, size, view, theme, fabric]);
  return <span className={s.icon} data-large={size >= 40 || undefined} style={{ width: size, height: size }}><canvas ref={ref} /></span>;
}

/** The same in the open design, by default as its chart shows it now. */
export function KeyIcon({ slot, size, view }: { slot: PaletteSlot; size?: number; view?: ChartView }) {
  const ed = useEditor();
  const current = useEditorState((st) => st.view);
  const tone = useChartCloth();
  const fabric = useEditorState((st) => clothColour(st.doc, tone));
  return <KeyIconView slot={slot} size={size} view={view ?? current} theme={ed.theme} fabric={fabric} />;
}
