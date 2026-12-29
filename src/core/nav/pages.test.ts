import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_IDS, type Level, type RoleId } from "../access/access";
import { afterSignIn, backTo, canOpen, homeOf, inApp, menu, opens, PAGE_IDS, PAGES, pageAt, parentOf, SERVER_PAGES, signInWay, START_PROJECT, startsProject, startOf, staysAfterSignIn, type Place, type Visitor } from "./pages";

const LEVELS: Level[] = ["use", "read", "none"];
/** Every mix of levels of every role: a new role joins by itself. */
const mixes = ROLE_IDS.reduce<Partial<Record<RoleId, Level>>[]>((all, r) => all.flatMap((m) => LEVELS.map((l) => ({ ...m, [r]: l }))), [{}]) as Record<RoleId, Level>[];
const OUT: Visitor = { signedIn: false, admin: false, roles: null, features: [] };
const visitors: Visitor[] = [OUT, ...[false, true].flatMap((admin) => [null, ...mixes].map((roles) => ({ signedIn: true, admin, roles, features: [] })))];
const inRoles = [undefined, ...ROLE_IDS];
const PLACES: Place[] = ["tabs", "app", "account"];
const me = (design: Level, stitch: Level, admin = false): Visitor => ({ signedIn: true, admin, roles: { design, stitch }, features: [] });

/** The addresses there are: every page.tsx. */
function routes(dir: string, at = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? routes(join(dir, e.name), e.name.startsWith("(") ? at : `${at}/${e.name}`) : e.name === "page.tsx" ? [at || "/"] : []);
}

describe("the list of pages (docs/archive/backlog/navigation.md)", () => {
  it("the server draws its own pages; every other one is the app's one document ([...path], drawn in the browser)", () => {
    const there = routes(join(process.cwd(), "src/app/[locale]"));
    expect(there.sort()).toEqual([...SERVER_PAGES.map((id) => PAGES[id].path), "/[...path]"].sort());
    expect(PAGE_IDS.filter((id) => !inApp(PAGES[id].path.replace(/\[\[?(\.\.\.)?[^\]]+\]\]?/g, "x")))).toEqual([...SERVER_PAGES]);
    expect(["/editor?open=p1", "/projects/abc", "/nothing", "/help", "/help/draw", "/privacy"].map(inApp)).toEqual([true, true, true, false, false, false]);
  });

  it("finds the page at an address", () => {
    expect(["/", "/projects", "/projects/abc", "/projects/stats", "/projects/stats/2025", "/help/draw", "/projects/a/b", "/nothing"].map(pageAt))
      .toEqual(["landing", "projects", "project", "myStats", "myStats", "helpPage", null, null]);
  });

  it("signing in: stays where one works or asked to be; else on to the main page", () => {
    expect(PAGE_IDS.filter((id) => !staysAfterSignIn(id))).toEqual(["landing", "start", "help", "helpPage", "support", "privacy"]);
    expect(staysAfterSignIn(null)).toBe(false);
  });

  it("signing in on a page the role lacks: home; on one it has, back there; not known yet: neither (redesign L18)", () => {
    const designer = me("use", "none"), stitcher = me("none", "use"), looks = me("none", "read"), both = me("use", "use");
    const from = (path: string, who: Visitor, role?: RoleId) => afterSignIn(path, who, role);
    expect([from("/projects/abc", designer), from("/patterns", stitcher), from("/editor", stitcher), from("/stitches", stitcher), from("/access", both, "stitch")]).toEqual(["/patterns", "/projects", "/projects", "/projects", "/projects"]);
    expect([from("/projects/abc?tab=diary#x", stitcher), from("/projects", looks), from("/patterns", both, "stitch"), from("/threads", designer), from("/check", stitcher)])
      .toEqual(["/projects/abc?tab=diary#x", "/projects", "/patterns", "/threads", "/check"]);
    expect([from("/help", designer), from("/nothing", stitcher)]).toEqual(["/patterns", "/projects"]);
    expect(from("/projects", { ...designer, roles: null })).toBeNull();
  });

  it("the way on: a page of a role goes through /start and back; a page for anyone stays; help goes home", () => {
    expect(signInWay("/projects/abc", "?tab=diary")).toEqual({ to: "/start?sign-in=1&back=%2Fprojects%2Fabc%3Ftab%3Ddiary", back: true });
    expect([signInWay("/access")?.back, signInWay("/stitches")?.back, signInWay("/editor")?.back]).toEqual([true, true, true]);
    expect([signInWay("/threads"), signInWay("/check"), signInWay("/account"), signInWay("/start", "?sign-in=1&back=%2Fprojects")]).toEqual([null, null, null, null]);
    expect([signInWay("/help/draw"), signInWay("/nothing")]).toEqual([{ to: "/start?sign-in=1", back: false }, { to: "/start?sign-in=1", back: false }]);
  });

  it("“Start a project” on the landing: Projects for who may open it, home for who may not", () => {
    expect(pageAt(START_PROJECT.split("?")[0]!)).toBe("start");
    expect(["?sign-in=1&for=project", "?sign-in=1", "?for=design", ""].map(startsProject)).toEqual([true, false, false, false]);
    expect(startsProject(START_PROJECT.slice(START_PROJECT.indexOf("?")))).toBe(true);
  });

  it("the page to come back to is one of the app's own: no other site, no page that isn't there", () => {
    expect(["/projects/abc", "/projects?new=project", "//evil.example/projects", "https://evil.example", "/nothing", "/\\evil.example", "/start?back=/start", "/help", "", null].map(backTo))
      .toEqual(["/projects/abc", "/projects?new=project", null, null, null, null, null, null, null, null]);
  });

  it("parents are pages", () => {
    for (const id of PAGE_IDS) if (PAGES[id].parent) expect(PAGE_IDS).toContain(PAGES[id].parent);
  });

  it("whoever sees a menu item can open it; home, the start and back always open", () => {
    for (const who of visitors) for (const role of inRoles) {
      for (const place of PLACES) for (const id of menu(place, who, role)) expect(opens(id, who)).toBe(true);
      expect(opens(homeOf(who, role), who)).toBe(true);
      expect(opens(startOf(who, role), who)).toBe(true);
      for (const id of PAGE_IDS) if (opens(id, who)) expect(opens(parentOf(id, who, role), who)).toBe(true);
    }
  });

  it("roles not known yet: wait — never no", () => {
    const who: Visitor = { signedIn: true, admin: false, roles: null, features: [] };
    for (const id of PAGE_IDS) if (PAGES[id].needs.roles) expect(canOpen(id, who)).toBe("wait");
  });
});

describe("who opens what", () => {
  it("signed out: the editor, Stitches, App check and the app's own pages; the rest asks to sign in", () => {
    expect(PAGE_IDS.filter((id) => opens(id, OUT))).toEqual(["landing", "start", "editor", "stitches", "check", "help", "helpPage", "support", "privacy"]);
    expect(canOpen("projects", OUT)).toBe("signIn");
    expect([homeOf(OUT), startOf(OUT)]).toEqual(["landing", "editor"]);
    expect(menu("tabs", OUT)).toEqual(["stitches", "check"]);
  });

  it("a designer: no projects, kept or not", () => {
    const who = me("use", "none");
    expect(menu("tabs", who, "design")).toEqual(["patterns", "threads", "beads", "fabrics", "stitches", "check"]);
    expect(canOpen("projects", who)).toBe("no");
    expect([homeOf(who), startOf(who)]).toEqual(["patterns", "patterns"]);
  });

  it("a stitcher: with Pro, and to look without it; never the editor", () => {
    for (const [level, answer] of [["use", "yes"], ["read", "read"]] as const) {
      const who = me("none", level);
      expect(menu("tabs", who, "stitch")).toEqual(["projects", "myStats", "threads", "beads", "fabrics"]);
      // the 👤 menu too, which names no role; its address still opens (redesign L18)
      expect(menu("tabs", who)).not.toContain("check");
      expect(canOpen("check", who)).toBe("yes");
      expect(canOpen("projects", who)).toBe(answer);
      expect(canOpen("editor", who)).toBe("no");
      expect([homeOf(who), startOf(who)]).toEqual(["projects", "projects"]);
    }
  });

  it("App check is the designer's: with both roles only while designing, and in 👤; without a role, as signed out", () => {
    expect([menu("tabs", me("use", "use"), "design"), menu("tabs", me("use", "use"), "stitch"), menu("tabs", me("use", "use")), menu("tabs", me("none", "none")), menu("tabs", OUT)].map((m) => m.includes("check")))
      .toEqual([true, false, true, true, true]);
  });

  it("both: the role they're in; a role they don't have is ignored", () => {
    expect(homeOf(me("use", "use"), "stitch")).toBe("projects");
    expect(homeOf(me("use", "use"), "design")).toBe("patterns");
    expect([startOf(me("use", "use"), "stitch"), startOf(me("use", "use"), "design")]).toEqual(["projects", "patterns"]);
    expect(homeOf(me("use", "none"), "stitch")).toBe("patterns");
  });

  it("admin pages are the admins', in 👤", () => {
    expect(menu("account", me("use", "none", true))).toEqual(["account", "usage", "access"]);
    expect(menu("account", me("use", "use"))).toEqual(["account"]);
    expect(canOpen("access", me("use", "use"))).toBe("no");
  });
});

describe("what a phone or tablet doesn't have (mobile 2.2)", () => {
  it("the editor, Patterns, Special stitches, reader checks, usage and access are laptop-only; the stitching pages are not", async () => {
    const { laptopOnly, PAGE_IDS } = await import("./pages");
    expect(PAGE_IDS.filter((id) => laptopOnly(id)).sort()).toEqual(["access", "check", "editor", "patterns", "stitches", "usage"]);
    expect(laptopOnly(null)).toBe(false);
    for (const id of ["projects", "project", "myStats", "threads", "beads", "fabrics", "account", "help", "start"] as const) expect(laptopOnly(id), id).toBe(false);
  });
});
