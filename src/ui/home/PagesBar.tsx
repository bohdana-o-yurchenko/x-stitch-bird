"use client";

import { useTranslations } from "next-intl";
import type { PageId } from "@/core/nav/pages";
import { AccountMenu, AccountPlace } from "../account/AccountButton";
import { marked, PageBar } from "../common/PageBar";
import { StorageMeter } from "../common/StorageMeter";
import { SyncStatus } from "../common/SyncStatus";
import { PagesMenu } from "../header/PagesMenu";
import { EditorLink } from "../nav/EditorLink";
import { usePagesBar } from "./usePagesBar";

/** The pages whose name stands nowhere on them: said to a screen reader. */
const UNNAMED: readonly PageId[] = ["projects", "patterns"];

/** The main pages' bar (SPEC §15.26): the pages, the sync sign, ☰ (language, theme, help — SPEC §15.49), the account. */
export function PagesBar({ section, own, user, pending, signInOpen, setSignInOpen, beforeSignOut, onSignedIn, returnTo }: {
  /** The page shown as current; none on the account page. */
  section: PageId | null;
  /** The section's own page is open, not one under it (a project). */
  own: boolean;
  user: { email: string; name?: string } | null;
  pending: boolean;
  signInOpen: boolean;
  setSignInOpen: (on: boolean) => void;
  beforeSignOut?: () => Promise<unknown>;
  onSignedIn?: () => void;
  /** Where signing in with Google leads back to; none: here. */
  returnTo?: string;
}) {
  const t = useTranslations("home");
  const { pages, link, role, toEditor } = usePagesBar({ section, signedIn: !!user, pending });
  return (
    <PageBar heading={own && section && UNNAMED.includes(section) ? t(section) : undefined} link={link} role={role} pages={pages}>
      {toEditor && <EditorLink className={marked({ signed: pending ? "out" : undefined })} />}
      {!!user && <StorageMeter signedIn />}
      <SyncStatus />
      <PagesMenu />
      {pending
        ? <AccountPlace />
        : <AccountMenu user={user} signInOpen={signInOpen} setSignInOpen={setSignInOpen} beforeSignOut={beforeSignOut} onSignedIn={onSignedIn} returnTo={returnTo} />}
    </PageBar>
  );
}
