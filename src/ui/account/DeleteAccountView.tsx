"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { Field, TextField } from "../kit";
import type { DeleteAccountVM } from "./useDeleteAccount";

export function DeleteAccountView({ email, onClose, typed, setTyped, busy, failed, matches, go }: DeleteAccountVM) {
  const t = useTranslations("accountPage");
  const td = useTranslations("dialogs");
  return (
    <Modal title={t("confirmTitle")} onClose={() => !busy && onClose()} buttons={[{ label: td("cancel"), disabled: busy }, { label: busy ? t("deleting") : t("confirmButton"), danger: true, disabled: !matches || busy, onClick: go }]}>
      <p style={{ marginTop: 0 }}>{t.rich("confirmBody", { email, b: (c) => <b>{c}</b> })}</p>
      <Field label={t("confirmLabel")}>
        {(ids) => <TextField id={ids.id} type="email" maxLength={254} autoComplete="off" autoFocus value={typed} onChange={setTyped} placeholder={email} error={failed} testId="account-delete-email" />}
      </Field>
    </Modal>
  );
}
