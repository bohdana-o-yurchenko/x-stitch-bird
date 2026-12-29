"use client";

import { useEffect, useRef, useState } from "react";
import type { QuantizeResult } from "@/core/imageToPattern/quantize";
import { clampSize, MAX_SIZE } from "@/core/pattern/createPattern";
import { resolveColor } from "@/core/pattern/resolve";
import { runImageToPattern } from "@/editor/heavy";
import { scaledPixels } from "@/platform/images";
import { useCommand, useEditor } from "../hooks/editor";

export interface ImageImportProps {
  image: HTMLImageElement;
  onClose: () => void;
}

/** The options, the pattern they give (recomputed in a worker) and its picture on the canvas. */
export function useImageImport({ image, onClose }: ImageImportProps) {
  const run = useCommand();
  const ed = useEditor();
  /** As wide as a pattern can be, narrower for a tall picture so its height fits too. */
  const maxW = Math.max(10, Math.min(MAX_SIZE, Math.floor((MAX_SIZE * image.width) / image.height)));
  const [o, set] = useState({ w: Math.min(100, image.width, maxW), k: 20, blends: false, skip: false, keepRef: true });
  /** The last count and what it was made of; `result` only while that is still what the fields say. */
  const [made, setMade] = useState<{ of: string; result: QuantizeResult } | null>(null);
  const width = clampSize(o.w, 10, maxW), colours = clampSize(o.k, 2, 60);
  const of = [width, colours, o.blends, o.skip].join();
  const shown = made?.result ?? null, result = made?.of === of ? made.result : null;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let current = true;
    void runImageToPattern({ pixels: scaledPixels(image, width), maxColours: colours, skipLightest: o.skip, blends: o.blends ? ed.doc.blends : null }).then((r) => current && setMade({ of, result: r }));
    return () => void (current = false);
  }, [of, width, colours, o.blends, o.skip, image, ed]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !shown) return;
    c.width = shown.w;
    c.height = shown.h;
    const g = c.getContext("2d")!, img = g.createImageData(shown.w, shown.h);
    shown.cells.forEach((id, i) => {
      const rgb = id ? resolveColor(ed.doc, id)?.rgb ?? [255, 255, 255] : [255, 255, 255];
      img.data.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], i * 4);
    });
    g.putImageData(img, 0, 0);
  }, [shown, ed]);

  const create = () => result && run("image.create", { result, image, keepReference: o.keepRef });
  return { o, set, maxW, result, shown, canvas, strands: ed.doc.strands || 2, create, onClose };
}

export type ImageImportVM = ReturnType<typeof useImageImport>;
