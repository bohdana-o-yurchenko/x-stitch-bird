"use client";

import { useTranslations } from "next-intl";
import { chartTitle } from "@/core/formats/pdf/chartPdf";
import { CELL_SIZES, CROSSES, LINES, MAX_CHARTS, OVERLAPS, PRESET_IDS, stitchesAcross, type CellSize } from "@/core/formats/pdf/printOptions";
import { DeleteButton, Modal, cx, ui } from "../common/widgets";
import { AsyncView, Button, ButtonGroup, Checkbox, fieldClass, GroupItem, IconButton, Select } from "../kit";
import s from "./print.module.css";
import type { PrintVM } from "./usePrint";

export function PrintView({ w, o, set, setChart, instructions, lined, open, toggle, preset, pickPreset, addChart, duplicate, move, remove, ok, plan, page, total, go, image, busy, failed, building, download, cancel, close }: PrintVM) {
  const t = useTranslations("print");
  const tAll = useTranslations();
  const cellLabel = (c: CellSize) => `${t(`cellSize.${String(c).replace(".", "_")}`)} — ${t("across", { n: Math.min(w, stitchesAcross(o, c)) })}`;

  return (
    <Modal
      title={t("title")}
      help="export#print"
      full
      onClose={close}
      buttons={[{ label: t("cancel") }, { label: t("download"), primary: true, disabled: !ok || !!building, onClick: () => (void download(), false as const) }]}
    >
      <div className={s.layout} data-no-shortcuts>
        <div className={s.settings}>
          <div className={s.presets}>
            <ButtonGroup mode="pressed" label={t("title")} testId="print-presets">
              {PRESET_IDS.map((id) => (
                <GroupItem key={id} on={preset === id} onClick={() => pickPreset(id)}>
                  {t(`preset.${id}`)}
                </GroupItem>
              ))}
            </ButtonGroup>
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
                        <Choice label={t("crossesLabel")} options={CROSSES} value={c.crosses} text={(v) => t(`crosses.${v}`)} hint={(v) => t(`crossesHint.${v}`)} onChange={(crosses) => setChart(i, { crosses })} />
                        {lined && <Choice label={t("linesLabel")} options={LINES} value={c.lines} text={(v) => t(`lines.${v}`)} hint={(v) => t(`linesHint.${v}`)} onChange={(lines) => setChart(i, { lines })} />}
                        <label className={fieldClass}>
                          {t("cell")}
                          <Select value={String(c.cell)} onChange={(v) => setChart(i, { cell: (v === "auto" ? "auto" : Number(v)) as CellSize })} testId="print-cell">
                            {CELL_SIZES.map((v) => <option key={String(v)} value={String(v)}>{cellLabel(v)}</option>)}
                          </Select>
                        </label>
                        <div className={s.inline}>
                          <span>{t("overlap")}</span>
                          <ButtonGroup mode="pressed" label={t("overlap")}>
                            {OVERLAPS.map((n) => (
                              <GroupItem key={n} on={c.overlap === n} onClick={() => setChart(i, { overlap: n })}>{n}</GroupItem>
                            ))}
                          </ButtonGroup>
                        </div>
                        <Checkbox onChange={(v) => setChart(i, { pageKey: v })} checked={c.pageKey}>
                          {t("pageKey")}
                        </Checkbox>
                        <Checkbox onChange={(v) => setChart(i, { key: v })} checked={c.key}>
                          {t("chartKey")}
                        </Checkbox>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {!ok && <p className={ui.warn}>{t("nothing")}</p>}
          </section>

          <section className={s.group}>
            <h3>{t("also")}</h3>
            {(["cover", "contents", "instructions", "howTo", "materials"] as const).map((k) => {
              const off = k === "instructions" && !instructions;
              return (
                <Checkbox onChange={(v) => set({ [k]: v })} checked={o[k] && !off} disabled={off} key={k} className={cx(off && s.off)}>
                  <span className={s.stack}>
                    {t(`section.${k}`)}
                    {off && <small className={s.note}>{t("noInstructions")}</small>}
                  </span>
                </Checkbox>
              );
            })}
          </section>

          <section className={s.group}>
            <h3>{t("paper")}</h3>
            <div className={s.pair}>
              <ButtonGroup mode="pressed" label={t("paper")}>
                {(["a4", "letter"] as const).map((p) => (
                  <GroupItem key={p} on={o.paper === p} onClick={() => set({ paper: p })}>{t(p)}</GroupItem>
                ))}
              </ButtonGroup>
              <ButtonGroup mode="pressed">
                {([false, true] as const).map((l) => (
                  <GroupItem key={String(l)} on={o.landscape === l} onClick={() => set({ landscape: l })}>{t(l ? "landscape" : "portrait")}</GroupItem>
                ))}
              </ButtonGroup>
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
              skeleton={ok ? <span className={s.status}>{t("making")}</span> : null}>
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

/** One setting of a chart: a label and a row of buttons, each with a hint. */
function Choice<T extends string>({ label, options, value, text, hint, onChange }: { label: string; options: readonly T[]; value: T; text: (v: T) => string; hint: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <div className={s.choice}>
      <span>{label}</span>
      <ButtonGroup mode="pressed" label={label}>
        {options.map((v) => (
          <GroupItem key={v} on={value === v} title={hint(v)} onClick={() => onChange(v)}>{text(v)}</GroupItem>
        ))}
      </ButtonGroup>
    </div>
  );
}
