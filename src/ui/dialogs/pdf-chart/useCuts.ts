"use client";

import { useEffect, useState } from "react";
import type { PdfContent } from "@/core/formats/pdfChart/content";
import type { SampleBox } from "@/core/formats/pdfChart/read";
import { renderPdfPage } from "@/platform/pdf";

/** Pictures of parts of pages: each page drawn once, at `side`, the boxes cut out of it with a margin of `pad` (of their size). */
export function useCuts(file: File, boxes: { key: string; box: SampleBox }[], sizes: PdfContent["pages"], side: number, pad = 0.12) {
  const [cuts, setCuts] = useState<Record<string, string>>({});
  const wanted = boxes.map((b) => b.key).join("|");
  useEffect(() => {
    let alive = true;
    void (async () => {
      const byPage = new Map<number, { key: string; box: SampleBox }[]>();
      for (const b of boxes) (byPage.get(b.box.page) ?? byPage.set(b.box.page, []).get(b.box.page)!).push(b);
      for (const [page, list] of byPage) {
        try {
          const r = await renderPdfPage(file, page + 1, side);
          const bmp = await createImageBitmap(r.blob);
          const size = sizes[page]!, k = r.w / size.w;
          const out: Record<string, string> = {};
          for (const { key, box } of list) {
            const m = Math.max(box.w, box.h) * pad, c = document.createElement("canvas");
            const sx = (box.x - m) * k, sy = (box.y - m) * k, sw = (box.w + 2 * m) * k, sh = (box.h + 2 * m) * k;
            c.width = Math.max(1, Math.round(sw));
            c.height = Math.max(1, Math.round(sh));
            c.getContext("2d")!.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
            out[key] = c.toDataURL();
          }
          bmp.close();
          if (!alive) return;
          setCuts((was) => ({ ...was, ...out }));
        } catch {
          // a page that can't be drawn: no pictures from it
        }
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the boxes as listed by `wanted`
  }, [file, wanted, side, pad]);
  return cuts;
}
