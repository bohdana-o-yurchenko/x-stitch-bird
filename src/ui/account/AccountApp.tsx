"use client";

import { AccountPanel } from "./AccountPanel";
import { AccountSection } from "./AccountSection";
import { AccountGone, AccountView } from "./AccountView";
import { useAccountPage } from "./useAccountPage";

/** The account page (SPEC §15.38): its logic is `useAccountPage`, its panel `AccountPanel`, its page `AccountSection`. */
export default function AccountApp() {
  const account = useAccountPage();
  if (account.deleted) return <AccountGone />;
  if (!account.allowed) return null;
  const { user, since } = account;
  return (
    <AccountView panel={user && <AccountPanel email={user.email} name={user.name} since={since} />}>
      <AccountSection account={account} />
    </AccountView>
  );
}
