"use client";

import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { ui } from "../common/widgets";
import { AsyncView, Button, Notice, NumberField, Waiting } from "../kit";
import s from "./straighten.module.css";
import type { StraightenVM } from "./useStraighten";

export function StraightenView({ img, area, canvas, size, corners, cols, setCols, rows, setRows, col, setCol, row, setRow, valid, busy, down, hover, reset, apply, onClose }: StraightenVM & { onClose: () => void }) {
  const t = useTranslations("straighten");

  const num = (label: string, value: number, set: (n: number) => void, min: number) => (
    <label className={s.num}>
      {label}
      <NumberField size="sm" min={min} max={1000} value={value} onChange={(v) => Number.isFinite(Number(v)) && set(Math.max(min, Math.round(Number(v))))} />
    </label>
  );

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-label={t("title")} data-testid="straighten">
      <div className={s.panel}>
        <div className={s.head}>
          <h2>{t("title")}<HelpLink to="import#straighten" /></h2>
          <p className={ui.hint}>{t("hint")}</p>
        </div>
        <div ref={area} className={s.area}>
          {/* the canvas is the content; while the photo is read, its words over the canvas */}
          <AsyncView data={img} waiting={<Waiting className={s.loading} label={t("loading")} />}>{() => null}</AsyncView>
          <canvas ref={canvas} style={{ width: size.w, height: size.h }} onPointerDown={down} onPointerMove={hover} data-testid="straighten-canvas" />
        </div>
        <div className={s.foot}>
          <span className={s.group}>
            <b>{t("area")}</b>
            {num(t("cols"), cols, setCols, 1)}
            <span>×</span>
            {num(t("rows"), rows, setRows, 1)}
          </span>
          <span className={s.group}>
            <b>{t("topLeft")}</b>
            {num(t("column"), col, setCol, -999)}
            {num(t("row"), row, setRow, -999)}
          </span>
          <span className={s.spacer} />
          {!valid && corners && <Notice size="sm">{t("crossed")}</Notice>}
          <Button size="sm" onClick={reset}>{t("reset")}</Button>
          <Button onClick={onClose}>{t("cancel")}</Button>
          <Button variant="primary" disabled={!valid || busy || !img} onClick={() => void apply()}>{busy ? t("working") : t("apply")}</Button>
        </div>
      </div>
    </div>
  );
}
