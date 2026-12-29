"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { KeyThread } from "@/core/formats/pdfChart/key";
import { parsePaletteId } from "@/core/formats/pdfChart/palette";
import { cx, ui } from "../../common/widgets";
import { Button, buttonClass, Icon, Swatch, Tabs } from "../../kit";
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

/** The window of the key step. */
export const keyModalClass = s.keyModal;

/** A symbol or a line style of the key: what was settled for it, and — opened — the choosing. */
function SettleRow({ testId, sample, thread, leftOut, unread, sub, open, onToggle, children }: {
  testId: string; sample: ReactNode; thread: { hex?: string; code: string; name: string } | null; leftOut: boolean;
  unread: string; sub: string; open: boolean; onToggle: (el: HTMLElement) => void; children: ReactNode;
}) {
  const t = useTranslations("pdfChart");
  const ok = !!thread || leftOut;
  return (
    <div className={cx(s.row, (!ok || open) && s.ground)} data-testid={testId}>
      {/* the whole row opens the choosing; what looks like a button says what it does */}
      <button type="button" className={s.rowHead} aria-expanded={open} onClick={(e) => onToggle(e.currentTarget)}>
        <span className={s.sample}>{sample}</span>
        <span className={s.rowText}>
          <span className={s.chosen}>
            {thread ? <><Swatch size="sm" hex={thread.hex} /><b>{thread.code}</b><span>{thread.name}</span></>
              : leftOut ? <span className={s.out}>{t("leftOut")}</span>
              : <><span className={s.sign}><Icon name="alert" /></span><b>{unread}</b></>}
          </span>
          <small>{sub}</small>
        </span>
        <span className={buttonClass({ size: "sm" })}>{ok ? t("change") : t("choose")}</span>
      </button>
      {open && <div className={s.rowBody}>{children}</div>}
    </div>
  );
}

/** The key: a thread for every symbol and line, set up beside the PDF it is read from. */
export function KeyStep(props: KeyStepProps) {
  const t = useTranslations("pdfChart");
  const { file, content, read, symbols, lines, fadedEmpty } = props;
  const { taken, open, samples, settled, allSet, othersOf, picked, known, view, setView, focus, focusRow, keyPage, place, setPlace, list, toggle, setSymbol, setLine } = useKeyStep(props);
  const colours = settled.symbols.map((x) => threadHex(x.thread) ?? null);
  const lineColours = settled.lineStyles.map((x) => hexOf(x.thread ?? undefined) ?? null);
  return (
    <div className={s.keyStep}>
      <div className={s.left}>
        <Tabs mode="tabs" size="sm" value={view} onChange={setView} options={[{ value: "pdf", label: t("viewPdf") }, { value: "chart", label: t("viewChart") }]} />
        {view === "pdf" ? (
          <PdfViewer file={file} sizes={content.pages} start={keyPage?.page ?? 0} focus={focus} row={focusRow} kept={place} onLeave={setPlace} />
        ) : (
          <ChartPreview read={read} colours={colours} lineColours={lineColours} picked={picked} fadedEmpty={fadedEmpty} />
        )}
      </div>
      <div className={s.keyList} ref={list}>
        <p className={ui.hint}>{allSet ? t("keyAllSet") : known === read.symbols.length ? t("keyAllRead") : t("keyHint", { read: known, total: read.symbols.length })}</p>
        {read.symbols.map((x, i) => {
          const thread = settled.symbols[i]!.thread;
          return (
            <SettleRow key={x.id} testId="pdf-chart-row" open={open === x.id} onToggle={(el) => toggle(x.id, el)}
              // eslint-disable-next-line @next/next/no-img-element -- the symbol as the PDF draws it
              sample={samples[x.id] ? <img src={samples[x.id]} alt="" /> : null}
              thread={thread ? { hex: threadHex(thread), code: threadLabel(thread), name: threadName(thread) } : null}
              leftOut={!thread && symbols[x.id] === "skip"} unread={t("notRead")}
              sub={`${x.keyText ? t("inKey", { text: x.keyText }) : t("notInKey")}, ${t("cells", { count: x.count })}`}>
              <ThreadSearch kinds={["thread", "bead"]} near={x.fill} taken={taken} others={othersOf(x.id)} onPick={(th) => setSymbol(x.id, th)} />
              <Button size="sm" onClick={() => setSymbol(x.id, "skip")}>{t("leaveOut")}</Button>
            </SettleRow>
          );
        })}
        {read.lineStyles.length > 0 && <h4 className={s.subhead}>{t("lines")}</h4>}
        {read.lineStyles.map((x, i) => {
          const key = `line:${i}`, thread = settled.lineStyles[i]!.thread;
          return (
            <SettleRow key={key} testId="pdf-chart-line" open={open === key} onToggle={(el) => toggle(key, el)}
              sample={<i className={s.lineSample} style={{ background: x.ink }} />}
              thread={thread ? { hex: hexOf(thread), code: idLabel(thread), name: idName(thread) } : null}
              leftOut={!thread && lines[i] === "skip"} unread={t("lineNotRead")} sub={t("lineCount", { count: x.count })}>
              <ThreadSearch kinds={["thread"]} near={null} taken={taken} others={othersOf(key)} onPick={(th) => setLine(i, th.ids[0]!)} />
              <Button size="sm" onClick={() => setLine(i, "skip")}>{t("leaveOutLines")}</Button>
            </SettleRow>
          );
        })}
      </div>
    </div>
  );
}
