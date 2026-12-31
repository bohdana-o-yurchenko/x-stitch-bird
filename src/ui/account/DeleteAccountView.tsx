"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { Field, TextField } from "../kit";
import type { DeleteAccountVM } from "./useDeleteAccount";

export function DeleteAccountView({ email, onClose, typed, setTyped, busy, failed, matches, go }: DeleteAccountVM) {
  const t = useTranslations("accountPage");
  const td = useTranslations("dialogs");
  return (
    <Modal icon="trash" title={t("confirmTitle")} locked={busy} onClose={onClose} buttons={[{ label: td("cancel") }, { label: t("confirmButton"), danger: true, disabled: !matches, onClick: go }]}>
      <p>{t("confirmBody")}</p>
      <p>{t.rich("confirmType", { email, b: (c) => <b style={{ overflowWrap: "anywhere" }}>{c}</b> })}</p>
      <Field label={t("confirmLabel")} error={failed ? t("failed") : null}>
        <TextField type="email" maxLength={254} autoComplete="off" autoFocus value={typed} onChange={setTyped} placeholder={email} testId="account-delete-email" />
      </Field>
    </Modal>
  );
}
