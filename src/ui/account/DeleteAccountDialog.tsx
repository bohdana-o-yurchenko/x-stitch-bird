"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { showToast } from "../common/PageToast";
import { Field, TextField } from "../kit";

/** Deleting the account can't be undone: the user types the account's email to confirm (SPEC §15.38). */
export function DeleteAccountDialog({ email, onDelete, onClose, onDeleted }: { email: string; onDelete: (typed: string) => Promise<boolean>; onClose: () => void; onDeleted: () => void }) {
  const t = useTranslations("accountPage");
  const td = useTranslations("dialogs");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const matches = typed.trim().toLowerCase() === email.trim().toLowerCase();
  const go = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onDelete(typed.trim());
    setBusy(false);
    if (ok) onDeleted();
    else {
      setFailed(true);
      showToast(t("failed"));
    }
    return false as const;
  };
  return (
    <Modal title={t("confirmTitle")} onClose={() => !busy && onClose()} buttons={[{ label: td("cancel"), disabled: busy }, { label: busy ? t("deleting") : t("confirmButton"), danger: true, disabled: !matches || busy, onClick: go }]}>
      <p style={{ marginTop: 0 }}>{t.rich("confirmBody", { email, b: (c) => <b>{c}</b> })}</p>
      <Field label={t("confirmLabel")}>
        {(ids) => <TextField id={ids.id} type="email" maxLength={254} autoComplete="off" autoFocus value={typed} onChange={setTyped} placeholder={email} error={failed} testId="account-delete-email" />}
      </Field>
    </Modal>
  );
}

