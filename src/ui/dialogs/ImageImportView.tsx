"use client";

import { useTranslations } from "next-intl";
import { clampSize } from "@/core/pattern/createPattern";
import { Modal, ui } from "../common/widgets";
import { Check, Field, NumberField, Select, Waiting } from "../kit";
import s from "./imageImport.module.css";
import type { ImageImportVM } from "./useImageImport";

export function ImageImportView({ o, set, maxW, result, shown, canvas, strands, create, onClose }: ImageImportVM) {
  const t = useTranslations("dialogs");
  return (
    <Modal
      wide icon="image" title={t("imageTitle")}
      help="start#from-photo"
      onClose={onClose}
      buttons={[
        { label: t("cancel") },
        { label: t("createPattern"), primary: true, disabled: !result, onClick: create },
      ]}
    >
      <div className={s.cols}>
        <div className={s.fields}>
          <div className={ui.grid2}>
            <Field label={t("width")}><NumberField min={10} max={maxW} value={o.w} onChange={(v) => set({ ...o, w: Number(v) })} onBlur={() => set({ ...o, w: clampSize(o.w, 10, maxW) })} /></Field>
            <Field label={t("maxColours")}><NumberField min={2} max={60} value={o.k} onChange={(v) => set({ ...o, k: Number(v) })} /></Field>
          </div>
          <Field label={t("use")}>
            <Select value={o.blends ? "b" : "d"} onChange={(v) => set({ ...o, blends: v === "b" })}>
              <option value="d">{t("useDmc")}</option>
              <option value="b">{t("useDmcBlends")}</option>
            </Select>
          </Field>
          <Field label={t("background")}>
            <Select value={o.skip ? "s" : "k"} onChange={(v) => set({ ...o, skip: v === "s" })}>
              <option value="k">{t("stitchAll")}</option>
              <option value="s">{t("skipLightest")}</option>
            </Select>
          </Field>
          <Check onChange={(v) => set({ ...o, keepRef: v })} checked={o.keepRef}>{t("keepReference")}</Check>
          <p className={ui.hint}>{t("widthRange", { min: 10, max: maxW })} {t("imageHint", { n: strands })}</p>
        </div>
        <div>
          <div className={s.box} data-testid="image-preview">
            <canvas ref={canvas} />
            {/* nothing for a second, then a spinner — over the picture as it was */}
            {!result && <Waiting className={s.counting} height="100%" />}
          </div>
          <p className={s.info}>{shown && t("imageInfo", { w: shown.w, h: shown.h, count: shown.used })}</p>
        </div>
      </div>
    </Modal>
  );
}
