import { levelIn, ROLE_IDS, ROLES, type Level, type RoleId } from "../access/access";

/*
 * Every page of the app, once (docs/archive/backlog/navigation.md): who may open it and which menu holds it. Menus, guards and
 * "home" are all worked out from this list — adding a page is one entry here, its page.tsx and its name.
 */

/** Switches that aren't roles: a page with `feature` is there only while that one is on. */
export const FEATURES = {} as const satisfies Record<string, object>;
export type FeatureId = string;

/** The menus: the tabs (on the editor, its list of pages), ☰ (the app), 👤 (me). */
export type Place = "tabs" | "app" | "account";

/** Every condition must hold; of `roles`, any one is enough. */
export interface Needs {
  signedIn?: boolean;
  roles?: readonly RoleId[];
  /** With `roles`: signed out may open it too. */
  orSignedOut?: boolean;
  admin?: boolean;
  feature?: FeatureId;
}

export interface Page {
  path: string;
  needs: Needs;
  /** Which menu holds it; none: reached from its own place (the landing, one project). */
  in?: Place;
  /** Its place in the menu, small first. */
  order?: number;
  /** Where "back" leads. */
  parent?: string;
  /** In this role's menus only, though everyone may open it by its address (help and old links lead there). */
  menuOf?: RoleId;
  /** Only on a laptop: a phone or tablet is told so (mobile plan 2.2) — nothing of it is loaded there. */
  laptop?: true;
}

const definePages = <T extends Record<string, Page>>(p: T): { readonly [K in keyof T]: Page } => p;

export const PAGES = definePages({
  landing: { path: "/", needs: {} },
  start: { path: "/start", needs: {} },
  editor: { path: "/editor", needs: { roles: ["design"], orSignedOut: true }, laptop: true },
  patterns: { path: "/patterns", needs: { roles: ["design"] }, in: "tabs", order: 10, laptop: true },
  projects: { path: "/projects", needs: { roles: ["stitch"] }, in: "tabs", order: 10 },
  project: { path: "/projects/[id]", needs: { roles: ["stitch"] }, parent: "projects" },
  myStats: { path: "/projects/stats/[[...year]]", needs: { roles: ["stitch"] }, in: "tabs", order: 15 },
  threads: { path: "/threads", needs: { signedIn: true }, in: "tabs", order: 20 },
  beads: { path: "/beads", needs: { signedIn: true }, in: "tabs", order: 30 },
  fabrics: { path: "/fabrics", needs: { signedIn: true }, in: "tabs", order: 40 },
  // files shared to the installed app (mobile plan 3.5): the share target's landing; a laptop shows it too, in its frame
  receive: { path: "/receive", needs: { roles: ["stitch"] } },
  stitches: { path: "/stitches", needs: { roles: ["design"], orSignedOut: true }, in: "tabs", order: 60, laptop: true },
  check: { path: "/check", needs: {}, menuOf: "design", in: "tabs", order: 70, laptop: true },
  account: { path: "/account", needs: { signedIn: true }, in: "account", order: 10 },
  usage: { path: "/stats", needs: { admin: true }, in: "account", order: 20, laptop: true },
  access: { path: "/access", needs: { admin: true }, in: "account", order: 30, laptop: true },
  help: { path: "/help", needs: {}, in: "app", order: 10 },
  helpPage: { path: "/help/[page]", needs: {}, parent: "help" },
  support: { path: "/support", needs: {}, in: "app", order: 20 },
  privacy: { path: "/privacy", needs: {}, in: "app", order: 30 },
});
export type PageId = keyof typeof PAGES;
/** Where a page is opened from a menu: its path without an optional rest ("/projects/stats/[[...year]]" → "/projects/stats"). */
export const hrefOf = (id: PageId): string => PAGES[id].path.replace(/\/\[\[\.\.\.[^\]]+\]\]$/, "");
export const PAGE_IDS = Object.keys(PAGES) as PageId[];
/** Only on a laptop (the editor, Patterns, Special stitches, reader checks, usage, access): phones and tablets don't have it. */
export const laptopOnly = (id: PageId | null): boolean => !!id && !!(PAGES[id] as Page).laptop;

/** The person, as the pages see them. `roles` null: not known yet. */
export interface Visitor {
  signedIn: boolean;
  admin: boolean;
  roles: Readonly<Record<RoleId, Level>> | null;
  features: readonly FeatureId[];
}

/**
 * `yes` · `read` (looking only) · `signIn` · `no` · `wait` (their roles aren't known yet: never "no"). Only what to show
 * depends on it — the server checks every request itself.
 */
export type Answer = "yes" | "read" | "signIn" | "no" | "wait";

export function canOpen(id: PageId, who: Visitor): Answer {
  const { signedIn, roles, orSignedOut, admin, feature } = PAGES[id].needs;
  if (feature && !who.features.includes(feature)) return "no";
  if (!who.signedIn) return (signedIn || roles || admin) && !orSignedOut ? "signIn" : "yes";
  if (admin && !who.admin) return "no";
  if (!roles) return "yes";
  if (!who.roles) return "wait";
  const levels = roles.map((r) => levelIn(who.roles!, r));
  return levels.includes("use") ? "yes" : levels.includes("read") ? "read" : "no";
}

/** It opens for them, if only to look. */
export const opens = (id: PageId, who: Visitor): boolean => ["yes", "read"].includes(canOpen(id, who));

/**
 * A menu's pages for this person, in order. `role`: the one they're in now — pages of other roles only are left out of
 * the tabs (absent: every role's). A page in one role's menus (`menuOf`) isn't there for someone with other roles only.
 */
export function menu(place: Place, who: Visitor, role?: RoleId): PageId[] {
  return PAGE_IDS.filter((id) => {
    const p = PAGES[id];
    if (p.in !== place || !opens(id, who)) return false;
    const had = who.signedIn ? rolesHad(who) : [];
    if (p.menuOf && ((had.length && !had.includes(p.menuOf)) || (role && who.signedIn && role !== p.menuOf))) return false;
    return !role || !who.signedIn || !p.needs.roles || p.needs.roles.includes(role);
  }).sort((a, b) => (PAGES[a].order ?? 0) - (PAGES[b].order ?? 0));
}

/** The page at an address without its language ("/projects/stats/2025" → myStats); null: no page. */
export function pageAt(path: string): PageId | null {
  const parts = path.split("/").filter(Boolean);
  const fits = PAGE_IDS.filter((id) => {
    const own = PAGES[id].path.split("/").filter(Boolean), rest = own.at(-1)?.startsWith("[[...");
    return (rest ? parts.length >= own.length - 1 : parts.length === own.length) && own.every((p, i) => p.startsWith("[") || p === parts[i]);
  });
  // of several, the one that names the most ("/projects/stats" is My stats, not a project called so)
  const named = (id: PageId) => PAGES[id].path.split("/").filter((p) => p && !p.startsWith("[")).length;
  return fits.sort((a, b) => named(b) - named(a))[0] ?? null;
}

/**
 * After signing in there, one stays: a place of work (the tabs' pages, the editor) or a page that asked to sign in. From
 * anywhere else (help, the landing page, no page at all) — on to the main page.
 */
export function staysAfterSignIn(id: PageId | null): boolean {
  if (!id) return false;
  const { signedIn, roles, admin } = PAGES[id].needs;
  return PAGES[id].in === "tabs" || !!(signedIn || roles || admin);
}

/** The page of the app an address leads to, to come back to after signing in; null: none, or not a place to stay. */
export function backTo(address: string | null): string | null {
  if (!address || !/^\/(?![/\\])/.test(address)) return null;
  return inApp(address) && staysAfterSignIn(pageAt(address.split(/[?#]/)[0]!)) ? address : null;
}

/**
 * The way on after signing in on the page at `path` (`rest`: its question and hash): through /start, which waits for
 * the roles (`afterSignIn`) — with `back` when the page may turn out to be theirs. Null: one just stays there.
 */
export function signInWay(path: string, rest = ""): { to: string; back: boolean } | null {
  const id = pageAt(path);
  if (id === "start") return null;
  if (!staysAfterSignIn(id)) return { to: "/start?sign-in=1", back: false };
  const { roles, admin } = PAGES[id!].needs;
  return roles || admin ? { to: `/start?sign-in=1&back=${encodeURIComponent(path + rest)}`, back: true } : null;
}

/**
 * Where signing in at `address` leads: back there — or home, from a page their role lacks (decided 23 Dec 2026) or one
 * nobody stays on. Null while the roles aren't known.
 */
export function afterSignIn(address: string | null, who: Visitor, role?: RoleId): string | null {
  if (!who.roles) return null;
  const back = backTo(address);
  return back && opens(pageAt(back.split(/[?#]/)[0]!)!, who) ? back : hrefOf(homeOf(who, role));
}

/** "Start a project" on the landing: signing in, asked in the words of a project, then Projects (or home, without that role). */
export const START_PROJECT = "/start?sign-in=1&for=project";
/** Whether an address's question is that one. */
export const startsProject = (search: string): boolean => new URLSearchParams(search).get("for") === "project";

/** The one role a page is for (pages of several, or of none, are in every role's tabs). */
export const onlyRole = (id: PageId): RoleId | null => (PAGES[id].needs.roles?.length === 1 ? PAGES[id].needs.roles![0]! : null);

/** The one role whose tabs a page is in; null: every role's. */
export const tabRole = (id: PageId): RoleId | null => (PAGES[id] as Page).menuOf ?? onlyRole(id);

/** Every page of the tabs, in order, whoever looks. */
export const TAB_PAGES: readonly PageId[] = PAGE_IDS.filter((id) => PAGES[id].in === "tabs").sort((a, b) => (PAGES[a].order ?? 0) - (PAGES[b].order ?? 0));

/** The roles a person has (to look with, too), in the list's order. */
export const rolesHad = (who: Visitor): RoleId[] => (who.roles ? ROLE_IDS.filter((r) => levelIn(who.roles!, r) !== "none") : []);

const mainPage = (who: Visitor, role: RoleId | undefined): PageId => {
  const had = rolesHad(who), r = role && had.includes(role) ? role : had[0];
  const own = r && (ROLES[r].home as PageId);
  return own && opens(own, who) ? own : (menu("tabs", who, r)[0] ?? "account");
};

/** Where the logo leads. */
export const homeOf = (who: Visitor, role?: RoleId): PageId => (who.signedIn ? mainPage(who, role) : "landing");
/** Where opening the app leads: the main page of the role last used; signed out, the editor. */
export const startOf = (who: Visitor, role?: RoleId): PageId => (who.signedIn ? mainPage(who, role) : "editor");
/** Where "back" leads: the page's own parent, else home. */
export const parentOf = (id: PageId, who: Visitor, role?: RoleId): PageId => (PAGES[id].parent as PageId | undefined) ?? homeOf(who, role);

/**
 * Pages the server draws, each its own document (the landing, help, support, privacy: read by search engines too).
 * Every other page is the app's: one document for all of them, the page chosen in the browser (B68 §14) — going from
 * one to another asks the server nothing, and the account, its records and the status start once per open.
 */
export const SERVER_PAGES: readonly PageId[] = ["landing", "help", "helpPage", "support", "privacy"];

/** An address (without its language) the app draws in the browser — a page of it, or none (its "not found"). */
export const inApp = (path: string): boolean => {
  const at = pageAt(path.split(/[?#]/)[0]!);
  return !at || !SERVER_PAGES.includes(at);
};
