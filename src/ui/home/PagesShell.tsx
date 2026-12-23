"use client";

import { RoomDialogHost } from "../common/RoomDialog";
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState } from "react";
import { pageAt, PAGE_IDS, PAGES, staysAfterSignIn } from "@/core/nav/pages";
import { useLocale } from "next-intl";
import { createLibrary } from "@/editor/library";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { PageGuard } from "../nav/PageGuard";
import { HomeHeader, type Section } from "./HomeHeader";
import { PageToast } from "../common/PageToast";
import { PhoneGate } from "../mobile/MobileSoon";
import { useWarmAccount } from "./useWarmAccount";
import { frame } from "../common/pageFrame";

/** The page of a menu a path is in: itself ("/projects/stats" → My stats), else its first part ("/projects/x" → projects). */
function sectionOf(path: string): Section | null {
  const own = pageAt(path);
  if (own && PAGES[own].in) return own;
  const first = `/${path.split("/")[1] ?? ""}`;
  return PAGE_IDS.find((id) => PAGES[id].path === first && PAGES[id].in) ?? null;
}

const OpenSignIn = createContext<() => void>(() => {});
/** Opens the sign-in dialog of the pages' bar — for a page's own "sign in" links. */
export const useOpenSignIn = () => useContext(OpenSignIn);

/**
 * The main pages' frame (SPEC §15.26): the bar on top — made once, so going from one page to another it stays put —
 * and the page under it, scrolling on its own (back at the top on each new page).
 */
export function PagesShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const at = pageAt(path);
  const leave = at !== "start" && !staysAfterSignIn(at);
  const { data: session, isPending } = useSession();
  const u = session?.user;
  const user = u ? { email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const [signInOpen, setSignInOpen] = useState(false);
  const openSignIn = useCallback(() => setSignInOpen(true), []);
  const scroller = useRef<HTMLDivElement>(null);
  // the other main pages' code, fetched while this one is idle: going to one isn't a blank moment the first time
  useEffect(() => {
    const load = () => {
      void import("./HomeApp");
      void import("../threads/ThreadsApp");
      void import("../fabrics/FabricsApp");
      void import("../projects/ProjectsApp");
    };
    const w = window as Window & { requestIdleCallback?: (f: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load);
    else setTimeout(load, 1500);
  }, []);
  // …and the account's lists the pages show, read once signed in: a page opens with them already there
  useWarmAccount(u?.id ?? null);
  // braces: Chrome's scrollTo returns a promise, which an effect mustn't
  useEffect(() => {
    // an address with a question (#…, the help) scrolls to it by itself
    if (!window.location.hash) scroller.current?.scrollTo(0, 0);
  }, [path]);

  // the privacy policy and support open on a phone too (the "mobile is coming" placeholder links to them)
  const Gate = at === "privacy" || at === "support" ? Fragment : PhoneGate;
  return (
    <Gate>
    <OpenSignIn value={openSignIn}>
      <div className={frame.shell}>
        <HomeHeader
          section={sectionOf(path)}
          user={user}
          pending={isPending}
          signInOpen={signInOpen}
          setSignInOpen={setSignInOpen}
          // the account's patterns leave this browser (it may be a shared computer)
          beforeSignOut={() => createLibrary().forgetAccountHere()}
          onSignedOut={() => router.refresh()}
          // from a page that isn't worked on (help, privacy…): on to the main page
          onSignedIn={leave ? () => router.push("/start?sign-in=1") : undefined}
          returnTo={leave ? `/${locale}/start?sign-in=1` : undefined}
        />
        <div ref={scroller} className={frame.scroller} data-page-scroller>
          <PageGuard onSignIn={openSignIn}>{children}</PageGuard>
        </div>
        <PageToast />
        <RoomDialogHost />
      </div>
    </OpenSignIn>
    </Gate>
  );
}
