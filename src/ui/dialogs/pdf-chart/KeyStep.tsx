"use client";

import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { KeyThread } from "@/core/formats/pdfChart/key";
import { parsePaletteId } from "@/core/formats/pdfChart/palette";
import { cx, ui } from "../../common/widgets";
import { Button, Tabs } from "../../kit";
import { PdfViewer } from "../PdfViewer";
import { ChartPreview } from "./ChartPreview";
import { ThreadSearch } from "./ThreadSearch";
import { useKeyStep, type KeyStepProps } from "./usePdfChart";
import s from "./pdfChart.module.css";

const hexOf = (id: string | undefined) => (id ? (parsePaletteId(id)?.hex ?? libraryColor(id)?.hex) : undefined);
const label = (e: ColorEntry | undefined) => (e ? `${e.brand} ${e.code}` : "?");
/** A thread id as the key row shows it: a colour of the numbered organizer by its number alone. */
const idLabel = (id: string) => {
  const c = parsePaletteId(id);
  return c ? c.code : label(libraryColor(id));
};
const idName = (id: string) => (parsePaletteId(id) ? "" : (libraryColor(id)?.name ?? ""));
const threadLabel = (t: KeyThread) => t.ids.map(idLabel).join(" + ");
const threadName = (t: KeyThread) => t.ids.map(idName).join(" + ");
const threadHex = (t: KeyThread | null) => (t ? hexOf(t.ids[0]) : undefined);

/** The key: a thread for every symbol and line, set up beside the PDF it is read from. */
export function KeyStep(props: KeyStepProps) {
  const t = useTranslations("pdfChart");
  const { file, content, read, symbols, lines, fadedEmpty } = props;
  const { taken, open, samples, settled, othersOf, picked, known, view, setView, focus, focusRow, keyPage, place, setPlace, list, toggle, setSymbol, setLine } = useKeyStep(props);
  const colours = settled.symbols.map((x) => threadHex(x.thread) ?? null);
  const lineColours = settled.lineStyles.map((x) => hexOf(x.thread ?? undefined) ?? null);
  return (
    <div className={s.keyStep}>
      <div className={s.left}>
        <Tabs size="sm" value={view} onChange={setView} options={[{ value: "pdf", label: t("viewPdf") }, { value: "chart", label: t("viewChart") }]} />
        {view === "pdf" ? (
          <PdfViewer file={file} sizes={content.pages} start={keyPage?.page ?? 0} focus={focus} row={focusRow} kept={place} onLeave={setPlace} />
        ) : (
          <ChartPreview read={read} colours={colours} lineColours={lineColours} picked={picked} fadedEmpty={fadedEmpty} />
        )}
      </div>
      <div className={s.keyList} ref={list}>
        <p className={ui.hint}>{known === read.symbols.length && read.lineStyles.every((x) => x.thread) ? t("keyAllRead") : t("keyHint", { read: known, total: read.symbols.length })}</p>
        {read.symbols.map((x, i) => {
          const c = symbols[x.id], thread = settled.symbols[i]!.thread, ok = !!thread || c === "skip";
          return (
            <div key={x.id} className={cx(s.row, !ok && s.unset, open === x.id && s.openRow)} data-testid="pdf-chart-row">
              <button type="button" className={s.rowHead} onClick={(e) => toggle(x.id, e.currentTarget)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the symbol as the PDF draws it */}
                <span className={s.sample}>{samples[x.id] ? <img src={samples[x.id]} alt="" /> : null}</span>
                <span className={s.rowText}>
                  <span className={s.chosen}>
                    {thread ? <><i style={{ background: threadHex(thread) }} /><b>{threadLabel(thread)}</b> {threadName(thread)}</> : c === "skip" ? <em>{t("leftOut")}</em> : <em className={s.warnText}>{t("notRead")}</em>}
                  </span>
                  <small className={ui.hint}>{x.keyText ? t("inKey", { text: x.keyText }) : t("notInKey")} · {t("cells", { count: x.count })}</small>
                </span>
                <span className={s.change}>{ok ? t("change") : t("choose")}</span>
              </button>
              {open === x.id && (
                <div className={s.rowBody}>
                  <ThreadSearch kinds={["thread", "bead"]} near={x.fill} taken={taken} others={othersOf(x.id)} onPick={(th) => setSymbol(x.id, th)} />
                  <Button variant="ghost" onClick={() => setSymbol(x.id, "skip")}>{t("leaveOut")}</Button>
                </div>
              )}
            </div>
          );
        })}
        {read.lineStyles.length > 0 && <h4 className={s.subhead}>{t("lines")}</h4>}
        {read.lineStyles.map((x, i) => {
          const key = `line:${i}`, c = lines[i], thread = settled.lineStyles[i]!.thread, ok = !!thread || c === "skip";
          return (
            <div key={key} className={cx(s.row, !ok && s.unset, open === key && s.openRow)} data-testid="pdf-chart-line">
              <button type="button" className={s.rowHead} onClick={(e) => toggle(key, e.currentTarget)}>
                <span className={s.sample}><i className={s.lineSample} style={{ background: x.ink }} /></span>
                <span className={s.rowText}>
                  <span className={s.chosen}>
                    {thread ? <><i style={{ background: hexOf(thread) }} /><b>{idLabel(thread)}</b> {idName(thread)}</> : c === "skip" ? <em>{t("leftOut")}</em> : <em className={s.warnText}>{t("lineNotRead")}</em>}
                  </span>
                  <small className={ui.hint}>{t("lineCount", { count: x.count })}</small>
                </span>
                <span className={s.change}>{ok ? t("change") : t("choose")}</span>
              </button>
              {open === key && (
                <div className={s.rowBody}>
                  <ThreadSearch kinds={["thread"]} near={null} taken={taken} others={othersOf(key)} onPick={(th) => setLine(i, th.ids[0]!)} />
                  <Button variant="ghost" onClick={() => setLine(i, "skip")}>{t("leaveOutLines")}</Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
