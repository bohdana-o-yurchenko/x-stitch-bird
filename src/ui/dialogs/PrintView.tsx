"use client";

import { useTranslations } from "next-intl";
import { chartTitle } from "@/core/formats/pdf/chartPdf";
import { CELL_SIZES, CROSSES, LINES, MAX_CHARTS, OVERLAPS, PRESET_IDS, stitchesAcross, type CellSize } from "@/core/formats/pdf/printOptions";
import { DeleteButton, Modal, cx } from "../common/widgets";
import { AsyncView, Button, Check, Choice, IconButton, Notice, Select, Tabs, Waiting } from "../kit";
import s from "./print.module.css";
import type { PrintVM } from "./usePrint";

export function PrintView({ w, o, set, setChart, instructions, lined, open, toggle, preset, pickPreset, addChart, duplicate, move, remove, ok, plan, page, total, go, image, busy, failed, building, download, cancel, close }: PrintVM) {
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
          <div className={s.presets}>
            <Tabs mode="pressed" label={t("title")} testId="print-presets" value={preset === "custom" ? null : preset} onChange={pickPreset}
              options={PRESET_IDS.map((id) => ({ value: id, label: t(`preset.${id}`) }))} />
          </div>

          <section className={s.group}>
            <div className={s.groupHead}>
              <h3>{t("charts")}</h3>
              <Button size="sm" disabled={o.charts.length >= MAX_CHARTS} onClick={addChart}>
                + {t("addChart")}
              </Button>
            </div>
            <ol className={s.charts} data-testid="print-charts">
              {o.charts.map((c, i) => {
                const isOpen = open === i, pages = plan?.charts[i];
                return (
                  <li key={i} className={cx(s.chart, isOpen && s.open)}>
                    <div className={s.chartHead}>
                      <button type="button" className={s.chartTitle} aria-expanded={isOpen} onClick={() => toggle(i)}>
                        <span className={s.num}>{i + 1}</span>
                        <span className={s.name}>{chartTitle(c, tAll, lined)}</span>
                        {pages && <span className={s.pagesNote}>{t("chartPages", { n: pages.chartPages + pages.keyPages })}</span>}
                      </button>
                      <span className={s.tools}>
                        <IconButton icon="duplicate" size="sm" label={t("duplicate")} disabled={o.charts.length >= MAX_CHARTS} onClick={() => duplicate(i)} />
                        <IconButton icon="up" size="sm" label={t("moveUp")} disabled={i === 0} onClick={() => move(i, -1)} />
                        <IconButton icon="lower" size="sm" label={t("moveDown")} disabled={i === o.charts.length - 1} onClick={() => move(i, 1)} />
                        <DeleteButton label={t("remove")} onClick={() => remove(i)} />
                      </span>
                    </div>
                    {isOpen && (
                      <div className={s.chartBody}>
                        <Choice label={t("crossesLabel")} group>
                          <Tabs size="sm" mode="pressed" value={c.crosses} onChange={(crosses) => setChart(i, { crosses })} options={CROSSES.map((v) => ({ value: v, label: t(`crosses.${v}`), title: t(`crossesHint.${v}`) }))} />
                        </Choice>
                        {lined && (
                          <Choice label={t("linesLabel")} group>
                            <Tabs size="sm" mode="pressed" value={c.lines} onChange={(lines) => setChart(i, { lines })} options={LINES.map((v) => ({ value: v, label: t(`lines.${v}`), title: t(`linesHint.${v}`) }))} />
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
                        <Check onChange={(v) => setChart(i, { pageKey: v })} checked={c.pageKey}>
                          {t("pageKey")}
                        </Check>
                        <Check onChange={(v) => setChart(i, { key: v })} checked={c.key}>
                          {t("chartKey")}
                        </Check>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {!ok && <Notice size="sm">{t("nothing")}</Notice>}
          </section>

          <section className={s.group}>
            <h3>{t("also")}</h3>
            {(["cover", "contents", "instructions", "howTo", "materials"] as const).map((k) => {
              const off = k === "instructions" && !instructions;
              return (
                <Check onChange={(v) => set({ [k]: v })} checked={o[k] && !off} disabled={off} key={k} hint={off ? t("noInstructions") : undefined}>{t(`section.${k}`)}</Check>
              );
            })}
          </section>

          <section className={s.group}>
            <h3>{t("paper")}</h3>
            <div className={s.pair}>
              <Tabs mode="pressed" label={t("paper")} value={o.paper} onChange={(p) => set({ paper: p })}
                options={(["a4", "letter"] as const).map((p) => ({ value: p, label: t(p) }))} />
              <Tabs mode="pressed" value={o.landscape} onChange={(l) => set({ landscape: l })}
                options={([false, true] as const).map((l) => ({ value: l, label: t(l ? "landscape" : "portrait"), icon: l ? "landscape" as const : "portrait" as const }))} />
            </div>
          </section>
        </div>

        <div className={s.preview}>
          <div className={s.bar}>
            <strong className={s.count} data-testid="print-pages">{total ? t("pages", { n: total }) : " "}</strong>
            <div className={s.nav}>
              <IconButton icon="back" size="sm" label={t("prev")} disabled={page <= 1} onClick={() => go(-1)} />
              <span>{total ? t("pageOf", { n: page, total }) : ""}</span>
              <IconButton icon="right" size="sm" label={t("next")} disabled={page >= total} onClick={() => go(1)} />
            </div>
          </div>
          <div className={s.sheet}>
            <AsyncView data={ok ? image : null} failed={!!failed} errorTitle={t("failed")} className={s.previewBox}
              waiting={ok ? <Waiting height="100%" label={t("making")} /> : null}>
              {/* a page drawn here as a blob URL: nothing for next/image to do */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {(src) => <img src={src} alt={t("pageOf", { n: page, total })} className={cx(busy && s.stale)} data-testid="print-preview" />}
            </AsyncView>
            {building && (
              <div className={s.building} role="status" data-testid="print-building">
                <strong>{t("building")}</strong>
                <div className={s.progress}><span style={{ width: `${building.total ? (100 * building.done) / building.total : 0}%` }} /></div>
                <span className={s.status}>{t("buildingPage", { done: building.done, total: building.total })}</span>
                <Button onClick={cancel}>{t("stop")}</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

