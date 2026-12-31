"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Modal } from "../../common/widgets";
import { Field, TextField } from "../../kit";
import { useGoToCell } from "./useSimpleDialogs";

export function GoToCellDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { text, error, type, go } = useGoToCell();
  return (
    <Modal icon="hash" title={t("gotoTitle")} help="check#go-to-cell" narrow onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("go"), primary: true, onClick: go }]}>
      <Field label={t("gotoLabel")} hint={t("gotoHint")} error={error ? t("badCell") : null}>
        <TextField autoFocus maxLength={NAME} value={text} placeholder="12, 40" onChange={type} onKeyDown={(e) => { if (e.key === "Enter" && go() !== false) onClose(); }} />
      </Field>
    </Modal>
  );
}
