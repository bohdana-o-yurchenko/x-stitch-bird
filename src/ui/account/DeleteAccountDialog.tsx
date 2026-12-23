"use client";

import { DeleteAccountView } from "./DeleteAccountView";
import { useDeleteAccount, type DeleteAccountProps } from "./useDeleteAccount";

/** Deleting the account can't be undone: the user types the account's email to confirm (SPEC §15.38). */
export function DeleteAccountDialog(props: DeleteAccountProps) {
  const vm = useDeleteAccount(props);
  return <DeleteAccountView {...vm} email={props.email} onClose={props.onClose} />;
}
