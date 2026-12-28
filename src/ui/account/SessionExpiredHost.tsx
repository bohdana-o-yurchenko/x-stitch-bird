"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { lastAccount } from "./accountHint";
import { SignInDialog } from "./SignInDialog";
import { useSessionExpired } from "./sessionExpired";

/**
 * The session ended while changes wait on this device (mobile 1.10): the sign-in as an overlay, saying why — once
 * signed in the changes go up. Who it was is already in the field. Closed, the sync status keeps saying "Sign in again to sync"; the changes stay queued.
 */
export function SessionExpiredHost() {
  const expired = useSessionExpired();
  const t = useTranslations("account");
  const [closed, setClosed] = useState(false);
  if (!expired || closed) return null;
  return <SignInDialog why={t("expiredWhy")} email={lastAccount()?.email} onClose={() => setClosed(true)} />;
}
