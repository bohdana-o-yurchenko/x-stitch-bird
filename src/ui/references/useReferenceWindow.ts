"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { place, WINDOW_MIN } from "@/core/geometry/windowPlace";
import type { RefWindowData } from "@/editor/types";
import { WheelReader } from "@/editor/viewport/viewport";
import { drawReference } from "@/render/referenceRenderer";
import { showToast } from "../common/PageToast";
import { useEditor, useEditorState } from "../hooks/editor";
import { useReferenceMarks } from "./useReferenceMarks";

let topZ = 31;

/** A reference window's state and gestures: moving and resizing it, panning, zooming and marking its photo. */
export function useReferenceWindow(data: RefWindowData) {
  const t = useTranslations();
  const ed = useEditor();
  useEditorState((st) => st.doc);
  // the stitched shading follows the pattern once editing pauses, not every step of a stroke
  useEditorState((st) => st.settledRevision);
  const hover = useEditorState((st) => (data.grid ? st.hoverCell : null));
  const [z, setZ] = useState(() => ++topZ);
  const [renaming, setRenaming] = useState(false);
  const [info, setInfo] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { ready, failed, retry, imageRef, marksRef, viewRef, hasMarksRef, saveMarks, keepForStroke, paint, takeBack, redo, clear } = useReferenceMarks(data);
  const update = (patch: Partial<RefWindowData>) => ed.references.update(data.id, patch);

  const fit = () => {
    const img = imageRef.current, b = body.current?.getBoundingClientRect();
    if (!img || !b) return;
    const sc = Math.min(b.width / img.width, b.height / img.height) * 0.96;
    viewRef.current = { s: sc, tx: (b.width - img.width * sc) / 2, ty: (b.height - img.height * sc) / 2 };
  };

  const redraw = () => {
    const c = canvas.current, b = body.current?.getBoundingClientRect();
    if (!c || !b?.width || !b.height || !imageRef.current || !marksRef.current || data.min) return;
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(b.width * dpr)) c.width = Math.round(b.width * dpr);
    if (c.height !== Math.round(b.height * dpr)) c.height = Math.round(b.height * dpr);
    if (!viewRef.current) fit();
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawReference(g, b.width, b.height, { image: imageRef.current, marks: marksRef.current, view: viewRef.current!, pattern: ed.doc, grid: data.grid, showStitched: data.showSt, hoverCell: hover }, ed.theme);
  };

  useEffect(redraw);
  useEffect(() => {
    const ro = new ResizeObserver(() => redraw());
    if (body.current) ro.observe(body.current);
    return () => ro.disconnect();
  });

  const pos = place(data, { w: window.innerWidth, h: window.innerHeight });
  const front = () => setZ(++topZ);

  const dragHead = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button,input")) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY, ox = data.x, oy = data.y;
    const move = (ev: PointerEvent) => update({ x: ox + ev.clientX - sx, y: oy + ev.clientY - sy });
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };

  const dragGrip = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY, ow = data.w, oh = data.h;
    const move = (ev: PointerEvent) => update({ w: Math.max(WINDOW_MIN.w, ow + ev.clientX - sx), h: Math.max(WINDOW_MIN.h, oh + ev.clientY - sy) });
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };

  // canvas: pan / zoom, marker and eraser strokes in image pixels
  const toImg = (e: { clientX: number; clientY: number }) => {
    const b = canvas.current!.getBoundingClientRect(), v = viewRef.current!;
    return { x: (e.clientX - b.left - v.tx) / v.s, y: (e.clientY - b.top - v.ty) / v.s, sx: e.clientX - b.left, sy: e.clientY - b.top };
  };
  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    paint(a, b);
    redraw();
  };
  const act = useRef<null | { pan: true; sx: number; sy: number; tx: number; ty: number } | { pan: false; last: { x: number; y: number } }>(null);
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageRef.current || !viewRef.current || !marksRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toImg(e);
    if (e.button === 1 || e.button === 2 || data.tool === "pan") {
      act.current = { pan: true, sx: p.sx, sy: p.sy, tx: viewRef.current.tx, ty: viewRef.current.ty };
      return;
    }
    if (e.button !== 0) return;
    keepForStroke();
    act.current = { pan: false, last: p };
    stroke(p, p);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageRef.current || !viewRef.current) return;
    const p = toImg(e);
    if (data.grid) {
      const cx = Math.floor(p.x / (imageRef.current.width / ed.doc.w)), cy = Math.floor(p.y / (imageRef.current.height / ed.doc.h));
      setInfo(cx >= 0 && cy >= 0 && cx < ed.doc.w && cy < ed.doc.h ? t("references.position", { col: cx + 1, row: cy + 1 }) : "");
    }
    const a = act.current;
    if (!a) return;
    if (a.pan) {
      viewRef.current = { ...viewRef.current, tx: a.tx + p.sx - a.sx, ty: a.ty + p.sy - a.sy };
      redraw();
    } else {
      stroke(a.last, p);
      a.last = p;
    }
  };
  const up = () => {
    const a = act.current;
    act.current = null;
    if (a?.pan) update({ view: viewRef.current });
    else if (a) saveMarks();
  };
  /** The same gestures as on the chart: pinch (or Ctrl/⌘ + wheel, or a mouse wheel) zooms, two fingers move. */
  const wheelReader = useRef(new WheelReader());
  const wheel = (e: WheelEvent) => {
    // never the browser's own page zoom or scroll
    e.preventDefault();
    e.stopPropagation();
    if (!viewRef.current) return;
    const b = canvas.current!.getBoundingClientRect(), sx = e.clientX - b.left, sy = e.clientY - b.top, v = viewRef.current, g = wheelReader.current.read(e);
    if (g.zoom) {
      const ns = Math.max(0.02, Math.min(40, v.s * g.zoom));
      viewRef.current = { s: ns, tx: sx - ((sx - v.tx) * ns) / v.s, ty: sy - ((sy - v.ty) * ns) / v.s };
    } else viewRef.current = { ...v, tx: v.tx + g.dx, ty: v.ty + g.dy };
    redraw();
    update({ view: viewRef.current });
  };
  const onWheel = useRef(wheel);
  useLayoutEffect(() => {
    onWheel.current = wheel;
  });
  /** After Undo or Redo of the marks. */
  const stepped = (done: boolean) => {
    if (!done) return;
    redraw();
    saveMarks();
  };
  const fitPhoto = () => {
    fit();
    redraw();
    update({ view: viewRef.current });
  };
  // without a question (ED11): the message and the window's Undo both bring the marks back
  const clearMarks = () => {
    if (!hasMarksRef.current) return;
    const bringBack = clear();
    redraw();
    saveMarks();
    showToast(t("dialogs.marksCleared", { name: data.name }), async () => { if (bringBack()) saveMarks(); });
  };

  // a native listener (React's are passive, so the browser would zoom the page too), on the canvas whenever it is
  // shown — a minimised window has none, and gets it again when restored
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const handle = (e: WheelEvent) => onWheel.current(e);
    c.addEventListener("wheel", handle, { passive: false });
    return () => c.removeEventListener("wheel", handle);
  }, [data.min]);

  return {
    data, ready, failed, retry, pos, z, front, dragHead, dragGrip, update, renaming,
    startRename: () => setRenaming(true),
    cancelRename: () => setRenaming(false),
    rename: (name: string) => { update({ name }); setRenaming(false); },
    showPage: (page: number) => void ed.references.showPage(data.id, page),
    canvas, body, info,
    leave: () => setInfo(""),
    down, move, up, fitPhoto, clearMarks,
    undoMark: () => stepped(takeBack()),
    redoMark: () => stepped(redo()),
    hide: () => ed.references.hide(data.id),
  };
}

export type ReferenceWindowVM = ReturnType<typeof useReferenceWindow>;
