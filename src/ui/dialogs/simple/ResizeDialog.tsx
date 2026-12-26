"use client";

import { useTranslations } from "next-intl";
import { clampSize, MAX_SIZE, MIN_SIZE } from "@/core/pattern/createPattern";
import { Modal, ui } from "../../common/widgets";
import { Field, NumberField, Select } from "../../kit";
import { useResize } from "./useSimpleDialogs";

export function ResizeDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { o, set, resize } = useResize();
  return (
    <Modal icon="ruler" title={t("resizeTitle")} help="start#size" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("resize"), primary: true, onClick: resize }]}>
      <div className={ui.grid2}>
        <Field label={t("width")}><NumberField min={MIN_SIZE} max={MAX_SIZE} value={o.w} onChange={(v) => set({ ...o, w: Number(v) })} onBlur={() => set({ ...o, w: clampSize(o.w) })} /></Field>
        <Field label={t("height")}><NumberField min={MIN_SIZE} max={MAX_SIZE} value={o.h} onChange={(v) => set({ ...o, h: Number(v) })} onBlur={() => set({ ...o, h: clampSize(o.h) })} /></Field>
        <Field label={t("anchor")}>
          <Select value={o.anchor} onChange={(v) => set({ ...o, anchor: v as "centre" | "topLeft" })}>
            <option value="centre">{t("anchorCentre")}</option>
            <option value="topLeft">{t("anchorTopLeft")}</option>
          </Select>
        </Field>
      </div>
      <p className={ui.hint}>{t("sizeRange", { min: MIN_SIZE, max: MAX_SIZE })} · {t("resizeHint")}</p>
    </Modal>
  );
}
