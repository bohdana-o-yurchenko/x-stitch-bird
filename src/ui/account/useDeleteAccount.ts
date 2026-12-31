"use client";

import { useState } from "react";

export type DeleteAccountProps = { email: string; onDelete: (typed: string) => Promise<boolean>; onClose: () => void; onDeleted: () => void };

/** The email typed to confirm, and the deleting. */
export function useDeleteAccount({ email, onDelete, onDeleted }: DeleteAccountProps) {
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
    // said under the email (DeleteAccountView): the dialog stays
    else setFailed(true);
    return false as const;
  };

  return { typed, setTyped, busy, failed, matches, go };
}

export type DeleteAccountVM = ReturnType<typeof useDeleteAccount> & Pick<DeleteAccountProps, "email" | "onClose">;
