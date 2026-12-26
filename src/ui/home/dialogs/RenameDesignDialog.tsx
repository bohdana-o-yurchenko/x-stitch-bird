"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Modal } from "../../common/widgets";
import { Field, TextField } from "../../kit";
import { useRenameDesign, type DesignDialogProps } from "../useDesignDialogs";

export function RenameDesignDialog(props: DesignDialogProps) {
  const t = useTranslations("home");
  const td = useTranslations("dialogs");
  const { name, setName, save } = useRenameDesign(props);
  const { onClose } = props;
  return (
    <Modal icon="edit" title={t("renameTitle")} onClose={onClose} buttons={[{ label: td("cancel") }, { label: t("save"), primary: true, disabled: !name.trim(), onClick: save }]}>
      <Field label={t("renameLabel")}>
        <TextField autoFocus maxLength={NAME} value={name} onChange={setName} onKeyDown={(e) => e.key === "Enter" && name.trim() && void save().then(onClose)} testId="rename-input" />
      </Field>
    </Modal>
  );
}
