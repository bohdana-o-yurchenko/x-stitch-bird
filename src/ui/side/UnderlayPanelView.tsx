"use client";

import { useTranslations } from "next-intl";
import type { Rect } from "@/core/pattern/types";
import { ROTATION_MAX, ROTATION_STEP } from "@/core/underlay/underlay";
import { ConfirmDelete, ui } from "../common/widgets";
import { Button, Check, Disclosure, Field, IconButton, NumberField, Select, Tabs } from "../kit";
import { Group } from "./Section";
import s from "./side.module.css";
import type { UnderlayPanelVM } from "./useUnderlayPanel";

const round = (v: number) => Math.round(v * 100) / 100;

export function UnderlayPanelView({ title, keys, u, pageBusy, confirm, setConfirm, update, setRect, add, page, rotate, straighten, fit, resetCrop, match, replace, remove }: UnderlayPanelVM & { title: string }) {
  const t = useTranslations("underlay");
  // none yet: the section is where one is added (SPEC §15.32)
  if (!u)
    return (
      <Group title={title} testId="underlay-panel">
        <p className={s.note}>{t("addHint")}</p>
        <Button variant="primary" className={s.selfStart} onClick={add} testId="underlay-add">{t("add")}</Button>
      </Group>
    );
  const rotation = u.rotation ?? 0;
  const editing = !u.behind;
  const num = (key: keyof Rect, label: string) => (
    <Field label={label}>
      <NumberField step={0.1} min={key === "w" || key === "h" ? 1 : undefined} value={round(u.rect[key])} onChange={(v) => Number.isFinite(Number(v)) && setRect({ [key]: (key === "w" || key === "h") ? Math.max(1, Number(v)) : Number(v) })} />
    </Field>
  );
  return (
    <div className={s.stack} data-testid="underlay-panel">
      <Group title={title}>
        {/* a PDF: its pages, one at a time behind the chart, each where it was placed (SPEC §15.41) */}
        {u.pdf && u.pdf.pages > 1 && (
          <div className={s.row} data-testid="underlay-pages">
            <IconButton icon="back" size="sm" label={t("prevPage")} disabled={pageBusy || u.pdf.page <= 1} onClick={() => page(u.pdf!.page - 1)} />
            <Select className={s.grow} label={t("page")} value={u.pdf.page} disabled={pageBusy} onChange={(v) => page(Number(v))} testId="underlay-page">
              {Array.from({ length: u.pdf.pages }, (_, i) => <option key={i} value={i + 1}>{t("pageOf", { page: i + 1, pages: u.pdf!.pages })}</option>)}
            </Select>
            <IconButton icon="right" size="sm" label={t("nextPage")} disabled={pageBusy || u.pdf.page >= u.pdf.pages} onClick={() => page(u.pdf!.page + 1)} />
          </div>
        )}
        {pageBusy && <p className={s.note} role="status">{t("drawingPage")}</p>}
        <Check kind="switch" onChange={(v) => update({ behind: v, visible: true })} checked={u.behind}>
          <b>{t("behind")}</b>
        </Check>
        <div className={s.row}>
          <Check kind="switch" onChange={(v) => update({ visible: v })} checked={u.visible}>
            {t("show")}
          </Check>
          <input type="range" className={s.grow} aria-label={t("opacity")} title={t("opacity")} min={10} max={100} value={Math.round(u.opacity * 100)} style={{ accentColor: "var(--accent)" }} onChange={(e) => update({ opacity: Number(e.target.value) / 100 })} />
        </div>
        {/* editing: what the pointer does, and how */}
        {editing ? (
          <>
            <Tabs mode="pressed" label={t("editing")} value={u.tool} onChange={(tool) => update({ tool })} options={[{ value: "move", label: t("move") }, { value: "crop", label: t("crop") }]} />
            <p className={s.note}>{t("editHint", keys)}</p>
          </>
        ) : (
          <p className={s.note}>{t("behindHint")}</p>
        )}
      </Group>
      <Group title={t("adjust")}>
        <div className={s.row}>
          <span className={s.words}>{t("rotation")}</span>
          <NumberField step={0.1} min={-ROTATION_MAX} max={ROTATION_MAX} value={round(rotation)} label={t("rotation")} testId="underlay-rotation" style={{ maxWidth: 76 }} onChange={(v) => rotate(Number(v))} />
          <IconButton icon="rotl" label={t("rotateLeft")} size="sm" onClick={() => rotate(rotation - ROTATION_STEP)} />
          <IconButton icon="rotr" label={t("rotateRight")} size="sm" onClick={() => rotate(rotation + ROTATION_STEP)} />
          <Button size="sm" disabled={!rotation} onClick={() => rotate(0)}>{t("rotationReset")}</Button>
        </div>
        <div className={s.buttons}>
          <Button size="sm" onClick={straighten}>{t("straighten")}</Button>
          <Button size="sm" onClick={fit}>{t("fit")}</Button>
          <Button size="sm" onClick={resetCrop}>{t("resetCrop")}</Button>
        </div>
        <Disclosure label={t("exactPosition")}>
          <div className={ui.grid2}>
            {num("x", t("x"))}
            {num("y", t("y"))}
            {num("w", t("w"))}
            {num("h", t("h"))}
          </div>
        </Disclosure>
      </Group>
      <Group>
        <Button variant="primary" icon="autofill" wide title={t("matchHint")} testId="match-start" onClick={match}>{t("match")}</Button>
        <div className={s.pair}>
          <Button size="sm" onClick={replace}>{t("replace")}</Button>
          <Button icon="trash" variant="dangerText" size="sm" onClick={() => setConfirm(true)}>{t("remove")}</Button>
        </div>
      </Group>
      {confirm && (
        <ConfirmDelete title={t("removeTitle")} confirm={t("removeConfirm")} onConfirm={remove} onClose={() => setConfirm(false)}>
          <p className={ui.hint}>{t("removeBody")}</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
