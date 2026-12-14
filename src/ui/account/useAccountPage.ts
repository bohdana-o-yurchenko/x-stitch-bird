"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { createLibrary } from "@/editor/library";
import { useRouter } from "@/i18n/navigation";
import { readUsage, useAccountUsage } from "../common/usage";
import { useHoldPage } from "../nav/PageGuard";
import { authClient } from "./authClient";
import { useSignedInOnly } from "./useSignedInOnly";

/**
 * The account page without its layout (mobile plan 2.3): who is signed in, the room as this device knows it (the last
 * reading, offline too), and deleting the account (asked first, the email typed to confirm). The laptop's page and
 * the phone's both lay this out.
 */
export function useAccountPage() {
  const locale = useLocale();
  const router = useRouter();
  const lib = useMemo(() => createLibrary(), []);
  const [deleted, setDeleted] = useState(false);
  const { session, allowed } = useSignedInOnly();
  const hold = useHoldPage();
  const u = session?.user;
  const user = u ? { id: u.id, email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const [confirming, setConfirming] = useState(false);
  const signedIn = !!u;
  useEffect(() => lib.setSignedIn(signedIn), [lib, signedIn]);
  // the room as this device knows it (quick wins QW5): the last reading kept here, offline too; never read here and
  // offline — said, with Try again
  const room = useAccountUsage(signedIn);
  const usage = room && room.checked !== null ? room : null;
  const usageFailed = !!room && room.checked === null && room.readFailed;
  const since = u?.createdAt ? new Date(u.createdAt).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }) : null;

  /** The account is gone: the page stays to say so, the session goes, the bar learns it. */
  const afterDeleted = () => {
    setConfirming(false);
    setDeleted(true);
    hold();
    void authClient.signOut().catch(() => {}).finally(() => router.refresh());
  };
  return { lib, user, signedIn, allowed, deleted, confirming, setConfirming, usage, usageFailed, retryUsage: () => readUsage(true), since, afterDeleted, deleteAccount: (typed: string) => lib.deleteAccount(typed) };
}
