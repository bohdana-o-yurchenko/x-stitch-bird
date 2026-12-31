// The parts of the redesign (docs/redesign-parts-map.md): parts.json says of each one whether it is built, /dev/parts
// (ui/parts) shows it. The page is only in development and test builds: nothing else may take its code.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";
import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import parts from "./parts.json";
import { EXAMPLES } from "./parts/examples";
import { ORDER } from "./parts/groups";
import { PLAYS } from "./parts/play";
import { posed } from "./parts/poses";

// a part that leads somewhere has the app's link, which asks for Next's router: not here
vi.mock("@/i18n/navigation", () => ({ Link: "a", useRouter: () => ({}), usePathname: () => "/", EDITOR: "/editor" }));

const SRC = join(__dirname, "..");
const PAGE = "app/[locale]/dev/parts/page.dev.tsx";
/** Used by one page only: built by that page's lane (the map, part 5), with the editor and its chart. ShareCard and MonthPictures are drawn in the picture to share (render/share): no part of their own here. */
const ONE_PAGE = ["AccountPanel", "Chart", "CheckList", "DayRow", "Editor", "FileCard", "KeyForm", "MirrorFrom", "MonthPictures", "NewPattern", "NowTool", "PeriodBar", "PeriodGraph", "PlanCard", "ProjectHead",
  "ShareCard", "Shortcuts", "StatsPanel", "SymbolPick", "ToolBar"];

const state = parts as Record<string, string>;
const names = Object.keys(state);
const all = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? all(p) : [p];
});

describe("every part of the canvas has its place", () => {
  it("the map's 102, Select (G5), CheckList (R1), GroupNav, ListPage and PeriodGraph (30 Dec), each built, a lane's or not yet", () => {
    expect(names).toHaveLength(107);
    expect(names.filter((n) => !/^(built|not yet|lane [A-I])$/.test(state[n]!))).toEqual([]);
  });

  it("a built one is on /dev/parts", () => expect(names.filter((n) => state[n] === "built" && !EXAMPLES[n])).toEqual([]));

  it("what is on /dev/parts is one of them", () => expect(Object.keys(EXAMPLES).filter((n) => !state[n])).toEqual([]));

  it("each part shown is in exactly one group, and the groups name nothing else", () => {
    expect([...ORDER].sort()).toEqual(Object.keys(EXAMPLES).sort());
  });

  it("each part shown has a playground", () => {
    expect(Object.keys(PLAYS).sort()).toEqual(Object.keys(EXAMPLES).sort());
  });

  it("one file for each part shown: parts.spec takes its pictures by these names", () => {
    const files = readdirSync(join(__dirname, "parts/examples")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(".tsx", ""));
    expect(files.sort()).toEqual(Object.keys(EXAMPLES).sort());
  });

  it("a sample takes only the chart's own symbols: an unknown one would be drawn as its name", () => {
    const dir = join(__dirname, "parts/examples");
    const used = readdirSync(dir).flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\bsym: "(?!line:)([^"]+)"/g)].map((m) => `${f} ${m[1]}`));
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((u) => !ALL_SYMBOLS.includes(u.split(" ")[1]!))).toEqual([]);
  });

  it("a part of one page has its lane, till it is built; no other part has one", () => {
    expect(ONE_PAGE.filter((n) => !/^(built|lane [A-I])$/.test(state[n] ?? ""))).toEqual([]);
    expect(names.filter((n) => state[n]!.startsWith("lane") && !ONE_PAGE.includes(n))).toEqual([]);
  });
});

describe("the page is never in a released build", () => {
  const pages = (phase: string) => nextConfig(phase).pageExtensions ?? [];
  afterEach(() => vi.unstubAllEnvs());

  it("its file is a page only in `next dev` and with NEXT_PUBLIC_DEV_PARTS=1", () => {
    vi.stubEnv("NEXT_PUBLIC_DEV_PARTS", "");
    expect(pages(PHASE_PRODUCTION_BUILD)).not.toContain("dev.tsx");
    expect(pages(PHASE_DEVELOPMENT_SERVER)).toContain("dev.tsx");
    vi.stubEnv("NEXT_PUBLIC_DEV_PARTS", "1");
    expect(pages(PHASE_PRODUCTION_BUILD)).toContain("dev.tsx");
  });

  it("no code of the app takes anything from it", () => {
    const takers = all(SRC).filter((p) => /\.tsx?$/.test(p) && !/\.test\./.test(p)).map((p) => relative(SRC, p))
      .filter((f) => !f.startsWith("ui/parts/") && /["'][^"'\n]*(?:ui|\.)\/parts(?:\/[^"'\n]*|\.json)?["']/.test(readFileSync(join(SRC, f), "utf8")));
    expect(takers).toEqual([PAGE]);
  });
});

describe("a state shown without a hand on it", () => {
  it("a rule for the pointer or the keyboard also takes the posed one", () => {
    expect(posed(".btn:hover")).toBe('.btn:is(:hover,[data-pose~="hover"])');
    expect(posed(".btn:active::before")).toBe('.btn:is(:active,[data-pose~="press"])::before');
    expect(posed(".a:focus-visible, .b:focus")).toBe('.a:is(:focus-visible,[data-pose~="focus"]), .b:is(:focus,[data-pose~="focus"])');
    expect(posed(".seg > button:hover:not(.on)")).toBe('.seg > button:is(:hover,[data-pose~="hover"]):not(.on)');
    expect(posed(".row:focus-within .more")).toBe('.row:is(:focus-within,[data-pose~="focus"],:has([data-pose~="focus"])) .more');
  });

  it("any other rule stays, and a second time changes nothing", () => {
    expect(posed(".btn:disabled")).toBe(".btn:disabled");
    expect(posed(posed(".btn:hover"))).toBe(posed(".btn:hover"));
  });
});
