"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Modal, ui } from "../../common/widgets";
import { controlClass } from "../../kit";
import { useGoToCell } from "./useSimpleDialogs";

export function GoToCellDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { text, error, type, go } = useGoToCell();
  return (
    <Modal title={t("gotoTitle")} help="check#go-to-cell" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("go"), primary: true, onClick: go }]}>
      <input className={controlClass()} autoFocus maxLength={NAME} value={text} placeholder="12, 40" onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && go() !== false) onClose(); }} />
      <p className={ui.hint}>{error ? t("badCell") : t("gotoHint")}</p>
    </Modal>
  );
}
