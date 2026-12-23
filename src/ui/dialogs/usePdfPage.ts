"use client";

import { useEffect, useRef, useState } from "react";
import { renderPdfPage } from "@/platform/pdf";
import { useEditor } from "../hooks/editor";

/** Long side of a page preview, in pixels: sharp at its size on screen, quick to draw. */
const PREVIEW_SIDE = 420;

export interface PdfPageProps {
  source: string;
  pages: number;
  name: string;
  to: "underlay" | "window";
  answer: (page: number | null) => void;
  onClose: () => void;
}

/** The page picked, and the previews drawn as their tiles scroll into view. */
export function usePdfPage({ source, pages, name, to, answer, onClose }: PdfPageProps) {
  const ed = useEditor();
  const [picked, setPicked] = useState(1);
  const [urls, setUrls] = useState<Record<number, string>>({});
  const [failed, setFailed] = useState(false);
  const wanted = useRef(new Set<number>());
  const wake = useRef<() => void>(() => {});
  const grid = useRef<HTMLDivElement>(null);

  // previews drawn one at a time, those in view first (in page order)
  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    const done = new Set<number>();
    void (async () => {
      const pdf = await ed.images.blob(source);
      if (!pdf) return setFailed(true);
      while (alive) {
        const next = [...wanted.current].filter((n) => !done.has(n)).sort((a, b) => a - b)[0];
        if (next === undefined) {
          await new Promise<void>((r) => (wake.current = r));
          continue;
        }
        done.add(next);
        try {
          const r = await renderPdfPage(pdf, next, PREVIEW_SIDE);
          if (!alive) break;
          const url = URL.createObjectURL(r.blob);
          made.push(url);
          setUrls((u) => ({ ...u, [next]: url }));
        } catch {
          if (next === 1) setFailed(true);
        }
      }
    })();
    return () => {
      alive = false;
      wake.current();
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [ed, source]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) wanted.current.add(Number((e.target as HTMLElement).dataset.page));
      wake.current();
    }, { root: grid.current, rootMargin: "200px" });
    grid.current?.querySelectorAll("[data-page]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pages]);

  // closing any other way (Esc, outside, Cancel) adds nothing
  const close = () => {
    answer(null);
    onClose();
  };
  const pick = (page: number) => {
    answer(page);
    onClose();
    return false as const;
  };
  return { pages, name, to, picked, setPicked, urls, failed, grid, close, pick };
}

export type PdfPageVM = ReturnType<typeof usePdfPage>;
