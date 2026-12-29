"use client";

import { useTranslations } from "next-intl";
import type { PdfContent } from "@/core/formats/pdfChart/content";
import type { ChartRead } from "@/core/formats/pdfChart/read";
import { cx, ui } from "../../common/widgets";
import { AsyncView, Check, Notice, Waiting } from "../../kit";
import { useCuts } from "./useCuts";
import s from "./pdfChart.module.css";

/** A page's card: its width over its height. */
const CARD = 210 / 260;

/** Which of the grids found make up the chart, over the pages they're on. */
export function GridsStep({ file, content, read, use, setUse }: { file: File; content: PdfContent; read: ChartRead; use: boolean[]; setUse: (u: boolean[]) => void }) {
  const t = useTranslations("pdfChart");
  const pages = [...new Set(read.grids.map((g) => g.page))];
  const sheets = useCuts(file, pages.map((page) => ({ key: String(page), box: { page, x: 0, y: 0, w: content.pages[page]!.w, h: content.pages[page]!.h } })), content.pages, 520, 0);
  const notes: string[] = [];
  if (read.stated && (read.stated.w !== read.w || read.stated.h !== read.h)) notes.push(t("gridsSize", { w: read.w, h: read.h, sw: read.stated.w, sh: read.stated.h }));
  if (read.issues.conflicts) notes.push(t("gridsConflicts", { count: read.issues.conflicts }));
  if (read.issues.unplaced) notes.push(t("gridsUnplaced", { count: read.issues.unplaced }));
  return (
    <>
      <p className={ui.hint}>{t("gridsHint")}</p>
      {notes.length > 0 && <Notice size="sm" className={s.note}>{notes.join(" ")}</Notice>}
      <p data-testid="pdf-chart-size">{t.rich("gridsMake", { w: read.w, h: read.h, b: (c) => <b>{c}</b> })}</p>
      <div className={s.pages}>
        {pages.map((page) => {
          const size = content.pages[page]!;
          // none of its grids taken in: the page is pale
          const out = read.grids.every((g, i) => g.page !== page || !use[i]);
          return (
            <figure key={page} className={s.page}>
              <div className={s.card}>
                <div className={cx(s.sheet, out && s.pale)} style={{ aspectRatio: `${size.w} / ${size.h}`, [size.w / size.h > CARD ? "width" : "height"]: "100%" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn here, as a data URL */}
                  <AsyncView data={sheets[String(page)]} waiting={<Waiting height="100%" size="sm" />} className={s.pageImage}>{(src) => <img src={src} alt="" />}</AsyncView>
                  {read.grids.map((g, i) => g.page === page && (
                    <span key={i} className={cx(s.box, !use[i] && s.off)} style={{ left: `${((g.x0 + 2) / size.w) * 100}%`, top: `${((g.y0 + 2) / size.h) * 100}%`, width: `${((g.cols * g.pitch - 4) / size.w) * 100}%`, height: `${((g.rows * g.pitch - 4) / size.h) * 100}%` }} />
                  ))}
                </div>
              </div>
              <figcaption>
                {read.grids.map((g, i) => g.page === page && (
                  <Check onChange={(v) => setUse(use.map((u, j) => (j === i ? v : u)))} disabled={!g.at} checked={!!use[i]} key={i} hint={g.at ? t("gridAt", { c1: g.at.col - read.origin.col + 1, c2: g.at.col - read.origin.col + g.cols, r1: g.at.row - read.origin.row + 1, r2: g.at.row - read.origin.row + g.rows }) : t("gridNoNumbers")}>{t("gridOnPage", { page: page + 1 })}</Check>
                ))}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}
