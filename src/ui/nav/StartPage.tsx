"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { afterSignIn, backTo, PAGES, startOf, startsProject, type Visitor } from "@/core/nav/pages";
import type { RoleId } from "@/core/access/access";
import { lastKnownAccess } from "@/editor/access";
import { useRouter } from "@/i18n/navigation";
import { useMode } from "../account/mode";
import { useSession } from "../account/useSession";
import { useOpenSignIn } from "../home/PagesShell";
import { SignInFirst } from "./PageGuard";
import { useVisitor } from "./useVisitor";
import { useDevice, Waiting } from "../kit";

/** How long to wait for the account's answer before going by this browser's guess. */
const PATIENCE = 4000;

/** Where a new thing is made, by where the role starts: a pattern in the editor, a project on Projects. */
const NEW: Partial<Record<string, string>> = { editor: "/editor?new=1", patterns: "/editor?new=1", projects: "/projects?new=project" };

/** `?to=new` (the installed app's shortcut): make one; else the main page (signed out, the editor). */
function target(to: string | null, who: Visitor, role: RoleId): string {
  const start = startOf(who, role);
  return (to === "new" && NEW[start]) || PAGES[start].path;
}

/** Sends on to where this person's role starts: by what this browser knows from last time, else once the account says. */
export function StartPage() {
  const t = useTranslations("account");
  const router = useRouter();
  const mode = useMode();
  const { isPending } = useSession();
  const who = useVisitor();
  const openSignIn = useOpenSignIn();
  // a tablet has no designs: the reason speaks of projects (as the dialog does)
  const tablet = useDevice() === "tablet";
  const known = !isPending && (!who.signedIn || who.roles);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const signIn = query.has("sign-in");
    // signed in on a page of a role (useAfterSignIn): back there, or home when it isn't theirs
    const back = backTo(query.get("back"));
    // "Start a project" on the landing: on to Projects, or home without that role
    const to = back ?? (startsProject(window.location.search) ? PAGES.projects.path : null);
    const go = (w: Visitor) => router.replace((to && afterSignIn(to, w, mode)) || target(query.get("to"), w, mode));
    // the landing page's Sign in: the dialog here; signed in, on to the main page (not the editor)
    // (come from a page that asked to sign in, the session is a moment late: what that page said stays, no dialog again)
    if (signIn && !isPending && !who.signedIn) return back ? undefined : openSignIn();
    if (known) return go(who);
    const last = signIn ? null : lastKnownAccess();
    if (last) return go({ ...who, signedIn: true, roles: last.roles });
    // the account doesn't say: the page one came from says so itself
    const timer = setTimeout(() => back ? router.replace(back) : go({ ...who, signedIn: true, roles: { design: "none", stitch: "none", [mode]: "use" } }), PATIENCE);
    return () => clearTimeout(timer);
  }, [known, who, mode, router, isPending, openSignIn]);
  // come to sign in, signed out: asked on the page too (the dialog may be closed)
  const asked = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).has("sign-in"), () => false);
  const project = useSyncExternalStore(() => () => {}, () => startsProject(window.location.search), () => false);
  // till the account says where to (the spinner comes after a second)
  if (!asked || isPending || who.signedIn) return <Waiting />;
  return <SignInFirst title={t("title")} body={t(tablet || project ? "whyProjects" : "why")} onSignIn={openSignIn} />;
}
