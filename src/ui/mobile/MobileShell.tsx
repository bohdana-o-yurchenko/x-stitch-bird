"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { pageAt } from "@/core/nav/pages";
import { usePathname } from "@/i18n/navigation";
import { SessionExpiredHost } from "../account/SessionExpiredHost";
import { SignInDialog } from "../account/SignInDialog";
import { setMode, useRoles } from "../account/mode";
import { useSession } from "../account/useSession";
import { TITLES, type AppPageId } from "../app/titles";
import { PageToast } from "../common/PageToast";
import { RoomDialogHost } from "../common/RoomDialog";
import { SyncStatus } from "../common/SyncStatus";
import { WhatsNewOnPage } from "../dialogs/ChangelogDialog";
import { usePressCounts } from "../hooks/usePressCounts";
import { useWarmAccount } from "../home/useWarmAccount";
import { IconButton, Modal, TopBar } from "../kit";
import { PageGuard } from "../nav/PageGuard";
import { useAfterSignIn } from "../nav/useAfterSignIn";
import { BarSlot } from "./BarAction";
import { MobileNav } from "./MobileNav";
import s from "./mobile.module.css";

/**
 * The phone's and tablet's frame for every page of the app (mobile plan 3.1): one column — a bar (☰, the page's title,
 * its one main action, the sync badge), the page under it, the burger's sheet over it. What the pages' frame does on a
 * laptop is done here too: the account's lists read as soon as it is known, the stitching mode, who may open the page.
 */
export function MobileShell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const path = usePathname();
  const at = pageAt(path) as AppPageId | null;
  const { data: session } = useSession();
  const roles = useRoles();
  // open for the page it was opened on: going to another page closes it
  const [drawerAt, setDrawerAt] = useState<string | null>(null);
  const drawer = drawerAt === path;
  const [signIn, setSignIn] = useState(false);
  const next = useAfterSignIn();
  usePressCounts();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useWarmAccount(session?.user?.id ?? null);
  // the mobile app is for stitching
  useEffect(() => {
    if (roles?.stitch) setMode("stitch");
  }, [roles]);
  const close = useCallback(() => setDrawerAt(null), []);
  const title = at && TITLES[at] ? t(TITLES[at]!) : t("app.title");
  return (
    <BarSlot value={slot}>
      <div className={s.shell} data-testid="mobile-shell">
        <TopBar title={title} testId="mobile-bar" action={<span ref={setSlot} className={s.slot} />} trailing={<SyncStatus compact />}>
          {/* the drawer goes when the four places come (step 5.1 of docs/redesign-prompts.md) */}
          <IconButton icon="menu" label={t("mobile.menu")} size="lg" onClick={() => setDrawerAt(path)} testId="topbar-menu" />
        </TopBar>
        <div className={s.scroller} data-page-scroller>
          <PageGuard onSignIn={() => setSignIn(true)}>{children}</PageGuard>
        </div>
        {drawer && <Modal sheet title={t("mobile.menu")} onClose={close} testId="mobile-drawer">
          <MobileNav onSignIn={() => { setDrawerAt(null); setSignIn(true); }} />
        </Modal>}
        {signIn && <SignInDialog onClose={() => setSignIn(false)} onSignedIn={next.onSignedIn} returnTo={next.returnTo} />}
        <PageToast />
        <RoomDialogHost />
        <WhatsNewOnPage />
        <SessionExpiredHost />
      </div>
    </BarSlot>
  );
}
