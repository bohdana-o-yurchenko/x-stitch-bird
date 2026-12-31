"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { NumberField } from "../kit";
import s from "./stockRows.module.css";

/** A piece of a size of one's own, asked from a fabric's row. */
export function OwnSizeDialog({ title, onAdd, onClose }: { title: string; onAdd: (w: number, h: number) => void; onClose: () => void }) {
  const t = useTranslations("stash");
  const td = useTranslations("dialogs");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const ok = Number(w) > 0 && Number(h) > 0 && Number(w) <= 1000 && Number(h) <= 1000;
  const add = () => {
    if (!ok) return false;
    onAdd(Number(w), Number(h));
  };
  return (
    <Modal narrow testId="piece-dialog" title={title} onClose={onClose} buttons={[{ label: td("cancel") }, { label: t("add"), primary: true, disabled: !ok, onClick: add }]}>
      <form className={s.ownSize} onSubmit={(e) => {
        e.preventDefault();
        if (add() !== false) onClose();
      }}>
        <NumberField autoFocus testId="piece-width" label={t("width")} placeholder={t("width")} value={w} onChange={setW} />×
        <NumberField label={t("height")} testId="piece-height" placeholder={t("height")} value={h} onChange={setH} />{t("cm")}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
