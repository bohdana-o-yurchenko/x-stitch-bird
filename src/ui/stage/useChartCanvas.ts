"use client";

import { useEffect, useRef } from "react";
import { scene } from "@/editor/chartScene";
import type { ToolPointer } from "@/editor/tools/types";
import { chartCloth } from "@/platform/themeColours";
import { ChartRenderer } from "@/render/ChartRenderer";
import { useEditor } from "../hooks/editor";

/** Draws the chart on the canvas through ChartRenderer and turns its pointer/wheel events into editor calls. */
export function useChartCanvas() {
  const ed = useEditor();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const renderer = new ChartRenderer(canvas, ed.theme, () => ({ ...scene(ed.state, { frame: ed.underlay.frame(), buttons: ed.underlay.rotateButtons() }), cloth: chartCloth() }));
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const first = !ed.viewport.width;
      ed.viewport.setSize(r.width, r.height);
      renderer.resize(r.width, r.height, window.devicePixelRatio || 1);
      if (first) ed.viewport.fit();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    let lastTheme = ed.theme;
    const unsub = ed.store.subscribe(() => {
      if (ed.theme !== lastTheme) renderer.setTheme((lastTheme = ed.theme));
      canvas.style.cursor = ed.tools.cursor();
      renderer.request();
    });

    const pointer = (e: PointerEvent | MouseEvent): ToolPointer => {
      const r = canvas.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
      const grid = ed.viewport.toGrid(sx, sy);
      return { sx, sy, grid, cell: { x: Math.floor(grid.x), y: Math.floor(grid.y) }, button: e.button, shift: e.shiftKey, alt: e.altKey };
    };
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      ed.viewport.endGlide();
      ed.tools.down(pointer(e));
      canvas.style.cursor = ed.tools.cursor();
    };
    const move = (e: PointerEvent) => {
      ed.tools.move(pointer(e));
      // every move, not only when the state changes: inside one large cell the pointer still crosses handles
      const cursor = ed.tools.cursor();
      if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
    };
    const up = (e: PointerEvent) => {
      ed.tools.up(pointer(e));
      canvas.style.cursor = ed.tools.cursor();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      ed.viewport.wheel(e, e.clientX - r.left, e.clientY - r.top);
    };
    const leave = () => ed.tools.leave();
    const dbl = () => ed.tools.cancel();
    const menu = (e: Event) => e.preventDefault();
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("dblclick", dbl);
    canvas.addEventListener("contextmenu", menu);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      ro.disconnect();
      unsub();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("dblclick", dbl);
      canvas.removeEventListener("contextmenu", menu);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [ed]);

  return { ref };
}
