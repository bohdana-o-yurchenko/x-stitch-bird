import { inApp, PAGES, pageAt, SERVER_PAGES, type PageId } from "@/core/nav/pages";

/** The app's pages: every page but the ones the server draws. */
export type AppPageId = Exclude<PageId, "landing" | "help" | "helpPage" | "support" | "privacy">;

/** Each app page's name in the tab's title (a key of the messages); none: the app's own ("пташечка — …"). */
export const TITLES: Record<AppPageId, string | null> = {
  start: null,
  editor: null,
  patterns: "home.title",
  projects: "projectsPage.title",
  project: "projectsPage.title",
  myStats: "projectsPage.statsTitle",
  threads: "threadsPage.title",
  beads: "threadsPage.titleBeads",
  fabrics: "fabricsPage.title",
  receive: "mobile.receivedTitle",
  stitches: "stitchesPage.title",
  check: "readerCheck.title",
  account: "accountPage.account",
  usage: "statsPage.title",
  access: "accessPage.title",
};

/** Not for search engines: one person's own things, the admin's. */
export const NOT_INDEXED: readonly AppPageId[] = ["start", "projects", "project", "myStats", "receive", "usage", "access"];

/** A page's title: its name and the app's. */
export const titleOf = (name: string) => `${name} — пташечка`;

/** The app's pages at an address of their own (no id), each drawn ahead while building. */
export const APP_PATHS: string[] = (Object.keys(TITLES) as AppPageId[])
  .filter((id) => !SERVER_PAGES.includes(id))
  .map((id) => PAGES[id].path.replace(/\/\[\[\.\.\.[^\]]+\]\]$/, ""))
  .filter((p) => !p.includes("["));

/** The app's page at an address (its parts after the language); null: none (a server's page, or no page at all). */
export function appPageAt(path: readonly string[]): AppPageId | null {
  const address = `/${path.join("/")}`;
  return inApp(address) ? (pageAt(address) as AppPageId | null) : null;
}
