"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fitIn, isConvex, toPhoto, toScreen } from "@/core/geometry/quad";
import { defaultCorners, type Quad } from "@/core/underlay/underlay";
import { drawStraighten } from "@/render/straightenScene";
import { useEditor } from "../hooks/editor";

/** How near a corner the pointer must be to take it, and the margin around the photo, px. */
const GRAB_R = 24, PAD = 28;

/** The straighten editor: the photo, its corners and grid as they're dragged, nudged and typed, and straightening. */
export function useStraighten(onClose: () => void) {
  const ed = useEditor();
  const [start] = useState(() => ed.underlay.straightenStart());
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [corners, setCorners] = useState<Quad | null>(start?.corners ?? null);
  const [cols, setCols] = useState(start?.cols ?? ed.doc.w);
  const [rows, setRows] = useState(start?.rows ?? ed.doc.h);
  const [col, setCol] = useState((start?.at.x ?? 0) + 1);
  const [row, setRow] = useState((start?.at.y ?? 0) + 1);
  const [active, setActive] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (start) void ed.images.load(start.source).then(setImg, () => onClose());
  }, [ed, start, onClose]);

  useLayoutEffect(() => {
    const el = area.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // photo → screen
  const fit = fitIn(size, img && { w: img.naturalWidth, h: img.naturalHeight }, PAD);
  const valid = !!corners && isConvex(corners) && cols >= 1 && rows >= 1;

  useEffect(() => {
    const c = canvas.current;
    if (!c || !img || !corners || !size.w) return;
    drawStraighten(c, { img, size, fit, corners, cols, rows, valid, active, dragging, theme: ed.theme });
  });

  const hit = (x: number, y: number) => {
    if (!corners) return null;
    let best: number | null = null, bd = GRAB_R;
    corners.forEach((p, i) => {
      const q = toScreen(fit, p), d = Math.hypot(q.x - x, q.y - y);
      if (d < bd) [best, bd] = [i, d];
    });
    return best;
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!corners || !img) return;
    const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const i = hit(x, y);
    if (i === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const q = toScreen(fit, corners[i]!), dx = q.x - x, dy = q.y - y;
    setActive(i);
    setDragging(true);
    const el = e.currentTarget;
    const move = (ev: PointerEvent) => {
      const p = toPhoto(fit, ev.clientX - r.left + dx, ev.clientY - r.top + dy);
      const clamped = { x: Math.max(0, Math.min(img.naturalWidth, p.x)), y: Math.max(0, Math.min(img.naturalHeight, p.y)) };
      setCorners((cur) => cur && (cur.map((c, j) => (j === i ? clamped : c)) as Quad));
    };
    const up = () => {
      setDragging(false);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };

  const hover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.cursor = hit(e.clientX - r.left, e.clientY - r.top) !== null ? "grab" : "default";
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || active === null || (e.target as HTMLElement).tagName === "INPUT") return;
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      setCorners((cur) => cur && (cur.map((c, j) => (j === active ? { x: c.x + d[0]! * step, y: c.y + d[1]! * step } : c)) as Quad));
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [active, onClose]);

  const apply = async () => {
    if (!valid || !corners) return;
    setBusy(true);
    await ed.underlay.straighten({ corners, cols, rows, at: { x: col - 1, y: row - 1 } });
    onClose();
  };

  const reset = () => img && setCorners(defaultCorners(img.naturalWidth, img.naturalHeight));

  return { start, img, area, canvas, size, corners, cols, setCols, rows, setRows, col, setCol, row, setRow, valid, busy, down, hover, reset, apply };
}

export type StraightenVM = ReturnType<typeof useStraighten>;
