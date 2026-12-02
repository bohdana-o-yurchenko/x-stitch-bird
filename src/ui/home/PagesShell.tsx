"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createLibrary } from "@/editor/library";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { HomeHeader, type Section } from "./HomeHeader";
import { PageToast } from "../common/PageToast";
import { useWarmAccount } from "./useWarmAccount";
import s from "./home.module.css";

const SECTIONS: readonly Section[] = ["patterns", "projects", "shopping", "threads", "beads", "fabrics", "stitches", "check", "stats", "access", "account"];

/** The section a path is in: its first part ("/threads" → threads, "/beads" → beads). */
function sectionOf(path: string): Section | null {
  const first = path.split("/")[1] ?? "";
  return (SECTIONS as readonly string[]).includes(first) ? (first as Section) : null;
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
    scroller.current?.scrollTo(0, 0);
  }, [path]);

  return (
    <OpenSignIn value={openSignIn}>
      <div className={s.shell}>
        <HomeHeader
          section={sectionOf(path)}
          user={user}
          pending={isPending}
          signInOpen={signInOpen}
          setSignInOpen={setSignInOpen}
          // the account's patterns leave this browser (it may be a shared computer)
          beforeSignOut={() => createLibrary().forgetAccountHere()}
          onSignedOut={() => router.refresh()}
        />
        <div ref={scroller} className={s.scroller}>
          {children}
        </div>
        <PageToast />
      </div>
    </OpenSignIn>
  );
}
