"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Modal } from "../../common/widgets";
import { controlClass, fieldClass } from "../../kit";
import { useRenameDesign, type DesignDialogProps } from "../useDesignDialogs";

export function RenameDesignDialog(props: DesignDialogProps) {
  const t = useTranslations("home");
  const td = useTranslations("dialogs");
  const { name, setName, save } = useRenameDesign(props);
  const { onClose } = props;
  return (
    <Modal title={t("renameTitle")} onClose={onClose} buttons={[{ label: td("cancel") }, { label: t("save"), primary: true, disabled: !name.trim(), onClick: save }]}>
      <label className={fieldClass}>
        {t("renameLabel")}
        <input className={controlClass()} autoFocus maxLength={NAME} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && name.trim() && void save().then(onClose)} data-testid="rename-input" />
      </label>
    </Modal>
  );
}
