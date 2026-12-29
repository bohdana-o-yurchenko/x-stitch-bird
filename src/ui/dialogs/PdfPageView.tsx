"use client";

import type { KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Modal, cx, ui } from "../common/widgets";
import s from "./pdfPage.module.css";
import { AsyncView, Button, Waiting } from "../kit";
import type { PdfPageVM } from "./usePdfPage";

/** One Tab stop: the arrows, Home and End go from page to page. */
function arrows(e: KeyboardEvent<HTMLDivElement>) {
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
  const at = all.indexOf(e.target as HTMLElement), row = all.filter((x) => x.offsetTop === all[0]!.offsetTop).length;
  const to = ({ ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + row, ArrowUp: at - row, Home: 0, End: all.length - 1 } as Record<string, number>)[e.key];
  if (to === undefined) return;
  e.preventDefault();
  all[to]?.focus();
}

export function PdfPageView({ pages, name, to, picked, setPicked, urls, failed, grid, close, pick }: PdfPageVM) {
  const t = useTranslations("dialogs");
  return (
    <Modal wide icon="file" title={t("pdfPageTitle")} help="import#pdf-pages" onClose={close} buttons={[{ label: t("cancel") }, { label: t(to === "underlay" ? "pdfPageAlign" : "pdfPageOpen", { page: picked }), primary: true, onClick: () => pick(picked) }]}>
      <p className={ui.hint} data-testid="pdf-page-hint">{t(to === "underlay" ? "pdfPageHintUnderlay" : "pdfPageHintWindow", { name, pages })}</p>
      {/* no pictures of the pages (the PDF can't be drawn here): said, and the pages still picked by their numbers */}
      {failed && <p>{t("pdfPageNoPreview")}</p>}
      <div className={cx(s.grid, failed && s.plain)} ref={grid} role="listbox" aria-label={t("pdfPageTitle")} data-testid="pdf-pages" onKeyDown={arrows}>
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => {
          const option = { role: "option", "aria-selected": n === picked, "data-page": n, tabIndex: n === picked ? 0 : -1, onClick: () => setPicked(n), onDoubleClick: () => pick(n) };
          return failed ? (
            <Button key={n} {...option} pressed={n === picked}>{t("pdfPageNumber", { page: n })}</Button>
          ) : (
            <button key={n} type="button" {...option} className={cx(s.page, n === picked && s.picked)}>
              <span className={s.sheet}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a page drawn here, as an object URL */}
                <AsyncView data={urls[n]} waiting={<Waiting height="100%" size="sm" />} className={s.pageImage}>{(src) => <img src={src} alt="" />}</AsyncView>
              </span>
              <span>{n}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
