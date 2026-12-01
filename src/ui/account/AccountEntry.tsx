"use client";

import dynamic from "next/dynamic";

// deleting the account also clears this browser's copies (IndexedDB): browser only
const AccountApp = dynamic(() => import("./AccountApp"), { ssr: false });

/** The account page (`/account`, SPEC §15.38). */
export function AccountEntry() {
  return <AccountApp />;
}
