"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Rect } from "@/core/pattern/types";
import { ROTATION_MAX, ROTATION_STEP } from "@/core/underlay/underlay";
import { Icon } from "../common/Icon";
import { ConfirmDelete, ui } from "../common/widgets";
import { useCommand, useEditorState, useKeyNames } from "../hooks/editor";
import s from "./side.module.css";
import { Button, ButtonGroup, Disclosure, GroupItem, IconButton, NumberField, Select, Switch, fieldClass } from "../kit";
import { sideStyles } from "../common/sideStyles";

const round = (v: number) => Math.round(v * 100) / 100;

/** The chart underlay (SPEC §15.15), in References: its controls — or, when the pattern has none, the way to add one. */
export function UnderlayPanel({ title }: { title: string }) {
  const t = useTranslations("underlay");
  const keys = useKeyNames();
  const run = useCommand();
  const u = useEditorState((st) => st.underlay);
  const pageBusy = useEditorState((st) => !!st.underlayPageBusy);
  const [confirm, setConfirm] = useState(false);
  // none yet: the section is where one is added (SPEC §15.32)
  if (!u)
    return (
      <div className={s.refPart} data-testid="underlay-panel">
        <div className={sideStyles.group}>
          <h4 className={sideStyles.groupTitle}>{title}</h4>
          <p className={ui.hint} style={{ margin: 0 }}>{t("addHint")}</p>
          <Button variant="primary" size="sm" style={{ alignSelf: "flex-start" }} onClick={() => run("underlay.pick")} testId="underlay-add">{t("add")}</Button>
        </div>
      </div>
    );
  const rotation = u.rotation ?? 0;
  const editing = !u.behind;
  const setRect = (patch: Partial<Rect>) => run("underlay.update", { rect: { ...u.rect, ...patch } });
  const num = (key: keyof Rect, label: string) => (
    <label className={fieldClass}>
      {label}
      <NumberField step={0.1} min={key === "w" || key === "h" ? 1 : undefined} value={round(u.rect[key])} onChange={(v) => Number.isFinite(Number(v)) && setRect({ [key]: (key === "w" || key === "h") ? Math.max(1, Number(v)) : Number(v) })} />
    </label>
  );
  return (
    <div className={s.refPart} data-testid="underlay-panel">
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{title}</h4>
        {/* a PDF: its pages, one at a time behind the chart, each where it was placed (SPEC §15.41) */}
        {u.pdf && u.pdf.pages > 1 && (
          <div className={s.prow} data-testid="underlay-pages">
            <IconButton kind="pager" label={t("prevPage")} disabled={pageBusy || u.pdf.page <= 1} onClick={() => run("underlay.page", u.pdf!.page - 1)}>‹</IconButton>
            <Select className={s.prowGrow} label={t("page")} value={u.pdf.page} disabled={pageBusy} onChange={(v) => run("underlay.page", Number(v))} testId="underlay-page">
              {Array.from({ length: u.pdf.pages }, (_, i) => <option key={i} value={i + 1}>{t("pageOf", { page: i + 1, pages: u.pdf!.pages })}</option>)}
            </Select>
            <IconButton kind="pager" label={t("nextPage")} disabled={pageBusy || u.pdf.page >= u.pdf.pages} onClick={() => run("underlay.page", u.pdf!.page + 1)}>›</IconButton>
          </div>
        )}
        {pageBusy && <p className={s.prowNote} style={{ margin: 0 }} role="status">{t("drawingPage")}</p>}
        <Switch onChange={(v) => run("underlay.update", { behind: v, visible: true })} checked={u.behind}>
          <b>{t("behind")}</b>
        </Switch>
        <div className={s.prow}>
          <Switch onChange={(v) => run("underlay.update", { visible: v })} checked={u.visible}>
            {t("show")}
          </Switch>
          <input type="range" className={s.prowGrow} aria-label={t("opacity")} title={t("opacity")} min={10} max={100} value={Math.round(u.opacity * 100)} style={{ accentColor: "var(--accent)" }} onChange={(e) => run("underlay.update", { opacity: Number(e.target.value) / 100 })} />
        </div>
        {/* editing: what the pointer does, and how */}
        {editing ? (
          <>
            <ButtonGroup mode="pressed" className={s.selfStart}>
              <GroupItem on={u.tool === "move"} onClick={() => run("underlay.update", { tool: "move" })}>{t("move")}</GroupItem>
              <GroupItem on={u.tool === "crop"} onClick={() => run("underlay.update", { tool: "crop" })}>{t("crop")}</GroupItem>
            </ButtonGroup>
            <p className={s.prowNote} style={{ margin: 0 }}>{t("editHint", keys)}</p>
          </>
        ) : (
          <p className={s.prowNote} style={{ margin: 0 }}>{t("behindHint")}</p>
        )}
      </div>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("adjust")}</h4>
        <div className={s.prow}>
          <span className={s.prowLabel}>{t("rotation")}</span>
          <NumberField step={0.1} min={-ROTATION_MAX} max={ROTATION_MAX} value={round(rotation)} label={t("rotation")} testId="underlay-rotation" style={{ maxWidth: 76 }} onChange={(v) => run("underlay.setRotation", Number(v))} />
          <Button size="sm" title={t("rotateLeft")} aria-label={t("rotateLeft")} onClick={() => run("underlay.setRotation", rotation - ROTATION_STEP)}>↺</Button>
          <Button size="sm" title={t("rotateRight")} aria-label={t("rotateRight")} onClick={() => run("underlay.setRotation", rotation + ROTATION_STEP)}>↻</Button>
          <Button size="sm" disabled={!rotation} onClick={() => run("underlay.setRotation", 0)}>{t("rotationReset")}</Button>
        </div>
        <div className={s.buttons}>
          <Button size="sm" onClick={() => run("underlay.openStraighten")}>{t("straighten")}</Button>
          <Button size="sm" onClick={() => run("underlay.fit")}>{t("fit")}</Button>
          <Button size="sm" onClick={() => run("underlay.resetCrop")}>{t("resetCrop")}</Button>
        </div>
        <Disclosure summary={t("exactPosition")}>
          <div className={ui.grid2}>
            {num("x", t("x"))}
            {num("y", t("y"))}
            {num("w", t("w"))}
            {num("h", t("h"))}
          </div>
        </Disclosure>
      </div>
      <div className={sideStyles.group}>
        <Button variant="primary" size="sm" style={{ alignSelf: "flex-start" }} title={t("matchHint")} testId="match-start" onClick={() => run("tool.select", "autofill")}>{t("match")}</Button>
        <div className={s.buttons}>
          <Button size="sm" onClick={() => run("underlay.replacePick")}>{t("replace")}</Button>
          <Button variant="dangerText" size="sm" onClick={() => setConfirm(true)}><Icon name="trash" size={15} />{t("remove")}</Button>
        </div>
      </div>
      {confirm && (
        <ConfirmDelete title={t("removeTitle")} confirm={t("removeConfirm")} onConfirm={() => run("underlay.remove")} onClose={() => setConfirm(false)}>
          <p className={ui.hint}>{t("removeBody")}</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
