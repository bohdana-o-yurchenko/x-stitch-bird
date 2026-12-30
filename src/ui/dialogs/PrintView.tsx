"use client";

import { useTranslations } from "next-intl";
import { chartTitle } from "@/core/formats/pdf/chartPdf";
import { CELL_SIZES, CROSSES, LINES, MAX_CHARTS, OVERLAPS, PRESET_IDS, stitchesAcross, type CellSize } from "@/core/formats/pdf/printOptions";
import { Async } from "../common/Async";
import { Modal, cx } from "../common/widgets";
import { Button, Card, Check, Choice, IconButton, Meter, Moving, motion, Placeholder, Room, Select, Spinner, Tabs, Waiting } from "../kit";
import s from "./print.module.css";
import type { PrintVM } from "./usePrint";

/** What a choice gives on paper: its colours are the print's, the same under every theme (data, not the app's look). */
const PAPER = "#fff", INK = "#1c1c1c", BLUE = "#2f63b5", RED = "#c22f3a", THREAD = "#4a6a8c", PALE = "#c3d2df", FADED = "#6c86a3";
const CROSS_SIGN = { bw: [PAPER, INK], contrast: [PAPER, BLUE], muted: [PALE, FADED], real: [THREAD, PAPER] } as const;
const LINE_SIGN = { hidden: null, bw: INK, contrast: RED, real: THREAD } as const;

const sign = (ground: string, mark: string | null) => (
  <svg className={s.sign} viewBox="0 0 14 14" aria-hidden="true">
    <rect x="0.5" y="0.5" width="13" height="13" rx="3" fill={ground} stroke="var(--mid)" />
    {mark && <path d={mark} />}
  </svg>
);
const crossSign = (v: keyof typeof CROSS_SIGN) => <span style={{ color: CROSS_SIGN[v][1] }} className={s.diamond}>{sign(CROSS_SIGN[v][0], "M7 3.5L10.5 7 7 10.5 3.5 7z")}</span>;
const lineSign = (v: keyof typeof LINE_SIGN) => <span style={{ color: LINE_SIGN[v] ?? undefined }} className={s.stroke}>{sign(PAPER, LINE_SIGN[v] && "M3.5 10.5l7-7")}</span>;

export function PrintView({ w, o, ids, sets, set, setChart, instructions, lined, open, toggle, preset, pickPreset, addChart, duplicate, move, remove, ok, plan, page, total, recount, go, image, stale, failed, again, building, download, cancel, close }: PrintVM) {
  const t = useTranslations("print");
  const tAll = useTranslations();
  const cellLabel = (c: CellSize) => `${t(`cellSize.${String(c).replace(".", "_")}`)} — ${t("across", { n: Math.min(w, stitchesAcross(o, c)) })}`;

  return (
    <Modal
      icon="file" title={t("title")}
      help="export#print"
      full
      onClose={close}
      buttons={[{ label: t("cancel") }, { label: t("download"), primary: true, disabled: !ok || !!building, onClick: () => (void download(), false as const) }]}
    >
      <div className={s.layout} data-no-shortcuts>
        <div className={s.settings}>
          <Card block>
            <div>
              <Choice label={t("presetsLabel")} group>
                <Tabs mode="pressed" size="sm" className={s.options} testId="print-presets" value={preset === "custom" ? null : preset} onChange={pickPreset}
                  options={PRESET_IDS.map((id) => ({ value: id, label: t(`preset.${id}`) }))} />
              </Choice>
              <Choice label={t("paper")} group>
                <div className={s.pair}>
                  <Tabs mode="pressed" size="sm" value={o.paper} onChange={(p) => set({ paper: p })}
                    options={(["a4", "letter"] as const).map((p) => ({ value: p, label: t(p) }))} />
                  <Tabs mode="pressed" size="sm" value={o.landscape} onChange={(l) => set({ landscape: l })}
                    options={([false, true] as const).map((l) => ({ value: l, label: t(l ? "landscape" : "portrait"), icon: l ? "landscape" as const : "portrait" as const }))} />
                </div>
              </Choice>
            </div>
          </Card>

          <Card title={t("charts")} icon="grid" actions={<Button size="sm" icon="plus" disabled={o.charts.length >= MAX_CHARTS} onClick={addChart}>{t("addChart")}</Button>}>
            <Moving by={ids.join()} view={String(sets)}><ol className={s.charts} data-testid="print-charts">
              {o.charts.map((c, i) => {
                const isOpen = open === i, pages = plan?.charts[i];
                return (
                  <li key={ids[i]} data-move={`chart ${ids[i]}`}>
                    <Card block>
                      <div className={s.chartHead}>
                        <button type="button" className={s.chartTitle} aria-expanded={isOpen} onClick={() => toggle(i)}>
                          <span className={s.num}>{i + 1}</span>
                          <span className={s.name}>
                            <strong>{chartTitle(c, tAll, lined)}</strong>
                            <span className={s.pagesNote}>{pages ? t("chartPages", { n: pages.chartPages + pages.keyPages }) : " "}</span>
                          </span>
                        </button>
                        <span className={s.tools}>
                          <IconButton icon="duplicate" variant="quiet" size="sm" label={t("duplicate")} disabled={o.charts.length >= MAX_CHARTS} onClick={() => duplicate(i)} />
                          <IconButton icon="up" variant="quiet" size="sm" label={t("moveUp")} disabled={i === 0} onClick={() => move(i, -1)} />
                          <IconButton icon="lower" variant="quiet" size="sm" label={t("moveDown")} disabled={i === o.charts.length - 1} onClick={() => move(i, 1)} />
                          <IconButton icon="trash" variant="quiet" size="sm" label={t("remove")} onClick={() => remove(i)} />
                        </span>
                      </div>
                      <Room open={isOpen}>
                        <div className={s.chartBody}>
                          <Choice label={t("crossesLabel")} group>
                            <Tabs size="sm" mode="pressed" className={s.options} value={c.crosses} onChange={(crosses) => setChart(i, { crosses })}
                              options={CROSSES.map((v) => ({ value: v, label: t(`crosses.${v}`), title: t(`crossesHint.${v}`), picture: crossSign(v) }))} />
                          </Choice>
                          {lined && (
                            <Choice label={t("linesLabel")} group>
                              <Tabs size="sm" mode="pressed" className={s.options} value={c.lines} onChange={(lines) => setChart(i, { lines })}
                                options={LINES.map((v) => ({ value: v, label: t(`lines.${v}`), title: t(`linesHint.${v}`), picture: lineSign(v) }))} />
                            </Choice>
                          )}
                          <Choice label={t("cell")}>
                            <Select value={String(c.cell)} onChange={(v) => setChart(i, { cell: (v === "auto" ? "auto" : Number(v)) as CellSize })} testId="print-cell">
                              {CELL_SIZES.map((v) => <option key={String(v)} value={String(v)}>{cellLabel(v)}</option>)}
                            </Select>
                          </Choice>
                          <Choice label={t("overlap")} group>
                            <Tabs size="sm" mode="pressed" value={c.overlap} onChange={(n) => setChart(i, { overlap: n })}
                              options={OVERLAPS.map((n) => ({ value: n, label: n }))} />
                          </Choice>
                          <Check onChange={(v) => setChart(i, { pageKey: v })} checked={c.pageKey}>{t("pageKey")}</Check>
                          <Check onChange={(v) => setChart(i, { key: v })} checked={c.key}>{t("chartKey")}</Check>
                        </div>
                      </Room>
                    </Card>
                  </li>
                );
              })}
            </ol></Moving>
          </Card>

          <Card block title={t("also")} icon="layers">
            <div>
              {(["cover", "contents", "instructions", "howTo", "materials"] as const).map((k) => {
                const off = k === "instructions" && !instructions;
                const [name, ...more] = t(`section.${k}`).split(" — ");
                return (
                  <Check onChange={(v) => set({ [k]: v })} checked={o[k] && !off} disabled={off} key={k} hint={off ? t("noInstructions") : undefined}>
                    {name}{more.length > 0 && <span className={s.more}> — {more.join(" — ")}</span>}
                  </Check>
                );
              })}
            </div>
          </Card>
        </div>

        <div className={s.preview}>
          <div className={s.bar}>
            <strong className={cx(s.count, recount && s.unsure)} data-testid="print-pages">{total ? t("pages", { n: total }) : " "}</strong>
            <div className={s.nav}>
              <IconButton icon="back" variant="quiet" size="sm" label={t("prev")} disabled={page <= 1} onClick={() => go(-1)} />
              <span className={cx(s.pageOf, recount && s.unsure)}>{total ? t("pageOf", { n: page, total }) : ""}</span>
              <IconButton icon="right" variant="quiet" size="sm" label={t("next")} disabled={page >= total} onClick={() => go(1)} />
            </div>
          </div>
          <div className={s.sheet} aria-busy={stale || undefined}>
            {ok ? (
              <Async data={failed ? null : image} failed={failed} onRetry={again} errorTitle={t("failed")} className={s.previewBox}
                waiting={<Waiting height="100%" label={t("making")} />}>
                {/* a page drawn here as a blob URL: nothing for next/image to do */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(src) => <img src={src} alt={t("pageOf", { n: page, total })} className={cx(stale && s.stale)} data-testid="print-preview" />}
              </Async>
            ) : <Placeholder size="sm" art="choose" title={t("nothing")} />}
            {/* longer than a moment: the wheel over the old page */}
            {ok && stale && !building && <span className={cx(s.again, motion.fadeIn, motion.late)} data-testid="print-again"><Spinner label={t("making")} /></span>}
            {building && (
              <div className={s.building} role="status" data-testid="print-building">
                <div className={s.buildingCard}>
                  <strong>{t("building")}</strong>
                  <Meter progress label={t("building")} value={building.done} max={building.total} className={s.progress} />
                  <span className={s.status}>{t("buildingPage", { done: building.done, total: building.total })}</span>
                  <Button onClick={cancel}>{t("stop")}</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

