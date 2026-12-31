"use client";

import { useEffect, useRef, useState } from "react";
import type { RefWindowData } from "@/editor/types";
import type { RefView } from "@/render/referenceRenderer";
import { useEditor } from "../hooks/editor";

const MAX_UNDO = 6;
/**
 * Longest side of the marks layer. Photos are kept as they came (SPEC §15.33), however big; the marks over them need
 * far less detail, and each undo step holds a copy of the layer. Marks from smaller photos keep their exact size.
 */
const MARKS_MAX = 2400;

type Step = { px: ImageData; marked: boolean };

/** A reference window's photo and view, and the marker layer over it: loading, drawing on it, undoing and saving. */
export function useReferenceMarks(data: RefWindowData) {
  const ed = useEditor();
  const imageRef = useRef<HTMLImageElement | null>(null);
  const marksRef = useRef<HTMLCanvasElement | null>(null);
  const hasMarksRef = useRef(!!data.marks);
  // the layer as it was, and whether there were marks in it then
  const undoRef = useRef<Step[]>([]);
  const redoRef = useRef<Step[]>([]);
  const viewRef = useRef<RefView | null>(data.view);
  const [, setLoaded] = useState(0);
  // the photo is on the screen, or couldn't be read (then Try again)
  const [ready, setReady] = useState(false);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const failed = failedImage === data.image;
  const [tries, setTries] = useState(0);

  // load the photo and the saved marks (marks are stored again only when they change)
  useEffect(() => {
    let alive = true;
    // another page (or another photo): its own marks, its own undo
    undoRef.current = [];
    redoRef.current = [];
    hasMarksRef.current = !!data.marks;
    viewRef.current = data.view;
    void ed.images.load(data.image).catch(() => {
      // a PDF page this browser hasn't drawn yet (SPEC §15.41): drawn, and this runs again with it
      // (drawn, the page has a new picture and this has run again; else it stays failed)
      if (alive) void (data.pdf ? ed.references.redrawPage(data.id) : Promise.resolve()).catch(() => {}).then(() => alive && setFailedImage(data.image));
      return Promise.reject(new Error("not here"));
    }).then(async (img) => {
      if (!alive) return;
      imageRef.current = img;
      const m = document.createElement("canvas");
      const k = Math.min(1, MARKS_MAX / Math.max(img.width, img.height));
      m.width = Math.max(1, Math.round(img.width * k));
      m.height = Math.max(1, Math.round(img.height * k));
      if (data.marks) {
        const saved = await ed.images.load(data.marks).catch(() => null);
        if (saved) m.getContext("2d")!.drawImage(saved, 0, 0, m.width, m.height);
      }
      marksRef.current = m;
      setReady(true);
      setLoaded((n) => n + 1);
    }).catch(() => {});
    return () => void (alive = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.image, tries]);

  const saveMarks = () => void ed.references.setMarks(data.id, hasMarksRef.current ? marksRef.current : null);

  const now = (): Step => {
    const m = marksRef.current!;
    return { px: m.getContext("2d")!.getImageData(0, 0, m.width, m.height), marked: hasMarksRef.current };
  };
  /** Keeps the layer as it is, for Undo: what was taken back before is gone. */
  const keep = () => {
    undoRef.current.push(now());
    redoRef.current = [];
  };
  const keepForStroke = () => {
    try {
      keep();
      if (undoRef.current.length > MAX_UNDO) undoRef.current.shift();
    } catch {}
  };
  /** A marker or eraser stroke from `a` to `b`, in image pixels. */
  const paint = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const g = marksRef.current!.getContext("2d")!;
    g.save();
    // strokes are in photo pixels; the layer may be smaller
    g.scale(marksRef.current!.width / imageRef.current!.width, marksRef.current!.height / imageRef.current!.height);
    g.globalCompositeOperation = data.tool === "eraser" ? "destination-out" : "source-over";
    g.strokeStyle = data.color;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = Math.max(1, data.size / viewRef.current!.s);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x + 0.01, b.y);
    g.stroke();
    g.restore();
    if (data.tool === "marker") hasMarksRef.current = true;
  };
  /** A step from one stack to the other; false when there's none. */
  const step = (from: Step[], to: Step[]) => {
    const kept = marksRef.current && from.pop();
    if (!kept) return false;
    try {
      to.push(now());
    } catch {} // no memory for it: that one can't be stepped back to
    marksRef.current!.getContext("2d")!.putImageData(kept.px, 0, 0);
    hasMarksRef.current = kept.marked;
    return true;
  };
  /** The last stroke (or clearing) taken back. */
  const takeBack = () => step(undoRef.current, redoRef.current);
  const redo = () => step(redoRef.current, undoRef.current);
  /** Everything drawn goes. The result brings it back (the message's Undo), under what was drawn since. */
  const clear = () => {
    const m = marksRef.current!, g = m.getContext("2d")!;
    keep();
    const was = undoRef.current.at(-1)!.px;
    g.clearRect(0, 0, m.width, m.height);
    hasMarksRef.current = false;
    return () => {
      // another page of a PDF by now: its marks are another layer
      if (marksRef.current !== m) return false;
      const since = document.createElement("canvas");
      since.width = m.width;
      since.height = m.height;
      since.getContext("2d")!.drawImage(m, 0, 0);
      keep();
      g.putImageData(was, 0, 0);
      g.drawImage(since, 0, 0);
      hasMarksRef.current = true;
      return true;
    };
  };

  const retry = () => {
    setFailedImage(null);
    setTries((n) => n + 1);
  };

  return { ready, failed, retry, imageRef, marksRef, viewRef, hasMarksRef, saveMarks, keepForStroke, paint, takeBack, redo, clear };
}
