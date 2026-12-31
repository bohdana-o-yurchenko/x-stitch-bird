"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../../common/widgets";
import { useDeleteDesign, type DesignDialogProps } from "../useDesignDialogs";

/** Delete, asked first — with a way to keep it as a file to load later (SPEC §15.37). */
export function DeleteDesignDialog(props: DesignDialogProps) {
  const t = useTranslations("home");
  const td = useTranslations("dialogs");
  const { remove, downloadAndRemove } = useDeleteDesign(props);
  const { p, onClose } = props;
  return (
    <Modal
      icon="trash" tone="bad" title={td("deleteSavedTitle", { name: p.name })}
      onClose={onClose}
      buttons={[
        { label: td("cancel") },
        { label: t("deleteDownload"), onClick: downloadAndRemove },
        { label: td("deleteSaved"), danger: true, onClick: remove },
      ]}
    >
      <p data-testid="confirm-delete">{t("deleteBody")}</p>
    </Modal>
  );
}
