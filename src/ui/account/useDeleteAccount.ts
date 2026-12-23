"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { showToast } from "../common/PageToast";

export type DeleteAccountProps = { email: string; onDelete: (typed: string) => Promise<boolean>; onClose: () => void; onDeleted: () => void };

/** The email typed to confirm, and the deleting. */
export function useDeleteAccount({ email, onDelete, onDeleted }: DeleteAccountProps) {
  const t = useTranslations("accountPage");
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

  return { typed, setTyped, busy, failed, matches, go };
}

export type DeleteAccountVM = ReturnType<typeof useDeleteAccount> & Pick<DeleteAccountProps, "email" | "onClose">;
