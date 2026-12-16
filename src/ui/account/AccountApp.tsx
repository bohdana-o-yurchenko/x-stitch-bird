"use client";

import { AccountView } from "./AccountView";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { useAccountPage } from "./useAccountPage";

/** The account page (SPEC §15.38): its logic is `useAccountPage`, its looks `AccountView`. */
export default function AccountApp() {
  const { user, allowed, deleted, confirming, setConfirming, usage, usageFailed, retryUsage, since, afterDeleted, deleteAccount } = useAccountPage();
  if (!allowed && !deleted) return null;
  return <AccountView user={user} deleted={deleted} usage={usage} usageFailed={usageFailed} since={since} onRetryUsage={retryUsage} onDelete={() => setConfirming(true)}
    deleteDialog={confirming && user && <DeleteAccountDialog email={user.email} onDelete={deleteAccount} onClose={() => setConfirming(false)} onDeleted={afterDeleted} />} />;
}
