"use client";

import { useTranslations } from "next-intl";
import { Modal, ui } from "../common/widgets";
import type { KeepPatternVM } from "./useKeepPattern";

export function KeepPatternView({ name, signIn, replace, download, onClose }: KeepPatternVM) {
  const t = useTranslations("keepPattern");
  return (
    <Modal
      icon="download" title={t("title")}
      help="start#keep-pattern"
      wide
      onClose={onClose}
      buttons={[
        { label: t("cancel") },
        { label: t("signIn"), onClick: signIn },
        // plain, so the one coloured button is the safe one
        { label: t("replace"), onClick: replace },
        { label: t("download"), primary: true, onClick: download },
      ]}
    >
      <div data-testid="keep-pattern">
        <p>{t("body", { name })}</p>
        <p className={ui.hint}>{t("why")}</p>
      </div>
    </Modal>
  );
}
