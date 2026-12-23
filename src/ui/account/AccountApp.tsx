"use client";

import { AccountSection } from "./AccountSection";
import { AccountView } from "./AccountView";
import { useAccountPage } from "./useAccountPage";

/** The account page (SPEC §15.38): its logic is `useAccountPage`, its cards `AccountSection`, its frame `AccountView`. */
export default function AccountApp() {
  const account = useAccountPage();
  if (!account.allowed && !account.deleted) return null;
  return (
    <AccountView>
      <AccountSection account={account} />
    </AccountView>
  );
}
