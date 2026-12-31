"use client";

import { Fragment, useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { inApp, laptopOnly, pageAt } from "@/core/nav/pages";
import { InApp, usePathname } from "@/i18n/navigation";
import { AccessEntry } from "../admin/AccessEntry";
import { AccountEntry } from "../account/AccountEntry";
import { SessionExpiredHost } from "../account/SessionExpiredHost";
import { NotFound } from "../common/NotFound";
import { EditorEntry } from "../EditorEntry";
import { FabricsEntry } from "../fabrics/FabricsEntry";
import { HomeEntry } from "../home/HomeEntry";
import { PagesShell } from "../home/PagesShell";
import { StartPage } from "../nav/StartPage";
import { ProjectEntry, ProjectsEntry, StatsEntry as MyStatsEntry } from "../projects/ProjectsEntry";
import { CheckEntry } from "../readerCheck/CheckEntry";
import { StatsEntry } from "../stats/StatsEntry";
import { StitchesEntry } from "../stitches/StitchesEntry";
import { AppShell } from "./AppShell";
import { PageCrash } from "./Crash";
import { MobileShell } from "../mobile/MobileShell";
import { MobileSoon } from "../mobile/MobileSoon";
import { MOBILE_SCREENS } from "@/core/nav/formFactor";
import { AccountScreen } from "../mobile/AccountScreen";
import { FabricsScreen } from "../mobile/FabricsScreen";
import { OnLaptop } from "../mobile/OnLaptop";
import { ReceivedScreen } from "../mobile/ReceivedScreen";
import { StashScreen } from "../mobile/StashScreen";
import { ProjectsScreen } from "../mobile/ProjectsScreen";
import { ProjectView } from "../mobile/ProjectScreen";
import { StatsScreen } from "../mobile/StatsScreen";
import { useFormFactor } from "../hooks/useFormFactor";
import { ThreadsEntry } from "../threads/ThreadsEntry";
import { TITLES, titleOf, type AppPageId } from "./titles";

/** Each app page, from the parts of its address after the page's own (a project's id, the year). */
const PAGE: Record<Exclude<AppPageId, "editor">, (rest: string[]) => React.ReactNode> = {
  start: () => <StartPage />,
  patterns: () => <HomeEntry />,
  projects: () => <ProjectsEntry />,
  project: ([id]) => <ProjectEntry id={decodeURIComponent(id ?? "")} />,
  myStats: ([year]) => <MyStatsEntry year={year ?? null} />,
  threads: () => <ThreadsEntry kind="thread" />,
  beads: () => <ThreadsEntry kind="bead" />,
  fabrics: () => <FabricsEntry />,
  receive: () => <ReceivedScreen />,
  stitches: () => <StitchesEntry />,
  check: () => <CheckEntry />,
  account: () => <AccountEntry />,
  usage: () => <StatsEntry />,
  access: () => <AccessEntry />,
};

/** The pages that have a screen of their own on a phone or tablet (mobile plan Stage 3). */
const MOBILE: Partial<Record<Exclude<AppPageId, "editor">, (rest: string[], tablet: boolean) => React.ReactNode>> = {
  projects: () => <ProjectsScreen />,
  account: () => <AccountScreen />,
  receive: () => <ReceivedScreen />,
  threads: () => <StashScreen kind="thread" />,
  beads: () => <StashScreen kind="bead" />,
  fabrics: () => <FabricsScreen />,
  // a tablet keeps the list beside the project; a phone has the project alone
  myStats: ([year]) => <StatsScreen year={year ?? null} />,
  project: ([id], tablet) => (tablet ? <ProjectsScreen selected={decodeURIComponent(id ?? "")} /> : <ProjectView id={decodeURIComponent(id ?? "")} />),
};

/** The parts of an address a page's own path doesn't name ("/projects/abc" → ["abc"]). */
function restOf(path: string): string[] {
  const parts = path.split("/").filter(Boolean);
  return parts.slice(parts[0] === "projects" && parts.length > 1 ? (parts[1] === "stats" ? 2 : 1) : parts.length);
}

const never = () => () => {};

/**
 * The app (B68 §14): one document for every page of it — the page under the bar is chosen here, in the browser, from
 * the address. Going from one page to another asks the server nothing (it works the same without the internet), and
 * what lives for the whole visit — the session, the account's records, the sync status, the full download — is made
 * once, not again on each page.
 *
 * The page is drawn only in the browser: the server's copy — the bar and an empty page (AppShell) — is the same for
 * every address, so the installed app's one saved copy opens any of them, and it paints before the scripts run.
 */
export function AppRoot() {
  const here = useSyncExternalStore(never, () => true, () => false);
  return <InApp value={inApp}>{here ? <AppPages /> : <AppShell />}</InApp>;
}

function AppPages() {
  const path = usePathname();
  const t = useTranslations();
  const at = pageAt(path) as AppPageId | null;
  const form = useFormFactor();
  const title = at ? TITLES[at] : null;
  const name = title ? t(title) : null;
  useEffect(() => {
    document.title = name ? titleOf(name) : t("app.title");
  }, [name, t]);
  // until the phone screens are released, a phone has only "mobile is coming": nothing of the app is loaded
  if (form === "phone" && !MOBILE_SCREENS) return <MobileSoon />;
  // crossing the line (a window resized, a tablet split) starts the tree again: dialogs close, the stores keep the state
  if (form !== "laptop" && laptopOnly(at)) return <MobileShell key={form}><OnLaptop /></MobileShell>;
  if (at === "editor") return <><EditorEntry /><SessionExpiredHost /></>;
  const page = at && at in PAGE ? PAGE[at as keyof typeof PAGE](restOf(path)) : <NotFound />;
  // a phone or tablet: a page that has its mobile screen (3.2 – 3.5) is drawn in the phone's frame; one that hasn't yet
  // keeps the pages' frame until it does
  const screen = at && at in MOBILE ? MOBILE[at as keyof typeof MOBILE]!(restOf(path), form === "tablet") : null;
  if (form !== "laptop" && screen) return <MobileShell key={form}><Fragment key={path}>{screen}</Fragment></MobileShell>;
  return (
    <PagesShell key={form}>
      {/* each address its own page (a new project, another year: drawn afresh), under the same bar */}
      <PageCrash key={path}>{page}</PageCrash>
      <SessionExpiredHost />
    </PagesShell>
  );
}
