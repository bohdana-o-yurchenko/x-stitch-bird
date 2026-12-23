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
  const [result, setResult] = useState<QuantizeResult | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let current = true;
    const w = clampSize(o.w, 10, maxW);
    void runImageToPattern({ pixels: scaledPixels(image, w), maxColours: clampSize(o.k, 2, 60), skipLightest: o.skip, blends: o.blends ? ed.doc.blends : null }).then((r) => current && setResult(r));
    return () => void (current = false);
  }, [o.w, o.k, o.blends, o.skip, image, ed, maxW]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !result) return;
    c.width = result.w;
    c.height = result.h;
    const g = c.getContext("2d")!, img = g.createImageData(result.w, result.h);
    result.cells.forEach((id, i) => {
      const rgb = id ? resolveColor(ed.doc, id)?.rgb ?? [255, 255, 255] : [255, 255, 255];
      img.data.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], i * 4);
    });
    g.putImageData(img, 0, 0);
    const scale = Math.max(1, Math.floor(Math.min(500 / result.w, 300 / result.h)));
    c.style.width = `${result.w * scale}px`;
    c.style.height = `${result.h * scale}px`;
  }, [result, ed]);

  const create = () => result && run("image.create", { result, image, keepReference: o.keepRef });
  return { o, set, maxW, result, canvas, strands: ed.doc.strands || 2, create, onClose };
}

export type ImageImportVM = ReturnType<typeof useImageImport>;
