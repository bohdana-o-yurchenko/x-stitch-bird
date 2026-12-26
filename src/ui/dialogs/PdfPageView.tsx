"use client";

import { useTranslations } from "next-intl";
import { Modal, cx, ui } from "../common/widgets";
import s from "./pdfPage.module.css";
import { AsyncView, Skeleton } from "../kit";
import type { PdfPageVM } from "./usePdfPage";

export function PdfPageView({ pages, name, to, picked, setPicked, urls, failed, grid, close, pick }: PdfPageVM) {
  const t = useTranslations("dialogs");
  return (
    <Modal wide icon="file" title={t("pdfPageTitle")} help="import#pdf-pages" onClose={close} buttons={[{ label: t("cancel") }, { label: t(to === "underlay" ? "pdfPageAlign" : "pdfPageOpen", { page: picked }), primary: true, onClick: () => pick(picked) }]}>
      <p className={ui.hint} data-testid="pdf-page-hint">{t(to === "underlay" ? "pdfPageHintUnderlay" : "pdfPageHintWindow", { name, pages })}</p>
      {/* no pictures of the pages (the PDF can't be drawn here): said, and the pages still picked by their numbers */}
      <AsyncView data={failed ? null : true} failed={failed} fallback={false} errorTitle={t("pdfPageNoPreview")} skeleton={null}>
        {() => (
      <div className={s.grid} ref={grid} role="listbox" aria-label={t("pdfPageTitle")} data-testid="pdf-pages">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="option"
            aria-selected={n === picked}
            data-page={n}
            className={cx(s.page, n === picked && s.picked)}
            onClick={() => setPicked(n)}
            onDoubleClick={() => pick(n)}
          >
            <span className={s.sheet}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn here, as an object URL */}
              <AsyncView data={urls[n]} skeleton={failed ? null : <Skeleton width="100%" height="100%" />} className={s.pageImage}>{(src) => <img src={src} alt="" />}</AsyncView>
            </span>
            <span className={s.label}>{n}</span>
          </button>
        ))}
      </div>
        )}
      </AsyncView>
    </Modal>
  );
}
