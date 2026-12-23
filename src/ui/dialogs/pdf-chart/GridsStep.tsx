"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PdfContent } from "@/core/formats/pdfChart/content";
import type { ChartRead } from "@/core/formats/pdfChart/read";
import { cx, ui } from "../../common/widgets";
import { AsyncView, Checkbox, Skeleton } from "../../kit";
import { useCuts } from "./useCuts";
import s from "./pdfChart.module.css";

/** Which of the grids found make up the chart, over the pages they're on. */
export function GridsStep({ file, content, read, use, setUse }: { file: File; content: PdfContent; read: ChartRead; use: boolean[]; setUse: (u: boolean[]) => void }) {
  const t = useTranslations("pdfChart");
  const pages = [...new Set(read.grids.map((g) => g.page))];
  const sheets = useCuts(file, pages.map((page) => ({ key: String(page), box: { page, x: 0, y: 0, w: content.pages[page]!.w, h: content.pages[page]!.h } })), content.pages, 520, 0);
  const notes: ReactNode[] = [];
  if (read.stated && (read.stated.w !== read.w || read.stated.h !== read.h)) notes.push(t("gridsSize", { w: read.w, h: read.h, sw: read.stated.w, sh: read.stated.h }));
  if (read.issues.conflicts) notes.push(t("gridsConflicts", { count: read.issues.conflicts }));
  if (read.issues.unplaced) notes.push(t("gridsUnplaced", { count: read.issues.unplaced }));
  return (
    <>
      <p className={ui.hint}>{t("gridsHint")}</p>
      {notes.map((n, i) => <p key={i} className={s.warn}>{n}</p>)}
      <p data-testid="pdf-chart-size">{t("gridsMake", { w: read.w, h: read.h })}</p>
      <div className={s.pages}>
        {pages.map((page) => {
          const size = content.pages[page]!;
          return (
            <figure key={page} className={s.page}>
              <div className={s.sheet} style={{ aspectRatio: `${size.w} / ${size.h}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn here, as a data URL */}
                <AsyncView data={sheets[String(page)]} skeleton={<Skeleton width="100%" height={320} className={s.loading} />}>{(src) => <img src={src} alt="" />}</AsyncView>
                {read.grids.map((g, i) => g.page === page && (
                  <span key={i} className={cx(s.box, !use[i] && s.off, !g.at && s.unplaced)} style={{ left: `${((g.x0 + 2) / size.w) * 100}%`, top: `${((g.y0 + 2) / size.h) * 100}%`, width: `${((g.cols * g.pitch - 4) / size.w) * 100}%`, height: `${((g.rows * g.pitch - 4) / size.h) * 100}%` }} />
                ))}
              </div>
              <figcaption>
                {read.grids.map((g, i) => g.page === page && (
                  <Checkbox onChange={(v) => setUse(use.map((u, j) => (j === i ? v : u)))} disabled={!g.at} checked={!!use[i]} key={i}>
                    <span>
                      {t("gridOnPage", { page: page + 1 })}
                      <small className={ui.hint}>{g.at ? t("gridAt", { c1: g.at.col - read.origin.col + 1, c2: g.at.col - read.origin.col + g.cols, r1: g.at.row - read.origin.row + 1, r2: g.at.row - read.origin.row + g.rows }) : t("gridNoNumbers")}</small>
                    </span>
                  </Checkbox>
                ))}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}
