// Stage 0 (docs/archive/stage0-thin-views-plan.md): the stitching side's components are thin views over logic hooks.
// A ratchet: a file's "logic markers" (store / editor calls, useChange, showToast, run(…)) may only go down.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const UI = __dirname;

/** Plain parts and pages of text: no app logic to keep out. */
const NOT_APP = new Set(["kit", "help", "landing"]);
const FOLDERS = readdirSync(UI).filter((n) => statSync(join(UI, n)).isDirectory() && !NOT_APP.has(n));
/** Smart dialogs keep their own draft and save themselves. */
const SMART_DIALOGS = new Set<string>([]);

/** Markers per file at the baseline (98fa287). Each task lowers its files' numbers; a file not listed has none. */
const FAT: Record<string, number> = {
  // refactor 9.2, when every folder came in
  "account/SignInDialog.tsx": 1, // its own `run()` around each sign-in step, not an editor command
  "common/DeviceSection.tsx": 1, // the sync panel's device label
  "common/PageToast.tsx": 1, // where `showToast` itself is written
  "common/RoomDialog.tsx": 1, // the room checks live with their dialog
  "home/PagesShell.tsx": 1, // starts the shared library
  "mobile/ProjectsScreen.tsx": 2, // the projects store's reload
  "mobile/ReceivedScreen.tsx": 3, // saves what was shared and says so
  "nav/StartPage.tsx": 1, // the last known access
};

function tsx(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return tsx(p);
    return n.endsWith(".tsx") ? [relative(UI, p)] : [];
  });
}

/** Imports of `@/editor/*` values (not `import type`), useChange, showToast, `run(`, `…Store.`. */
export function markers(src: string): number {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const editorImports = [...code.matchAll(/^import\s+(?!type\b)[^;]*?from\s+["']@\/editor\/[^"']+["']/gms)].length;
  const count = (re: RegExp) => [...code.matchAll(re)].length;
  return editorImports + count(/\buseChange\b/g) + count(/\bshowToast\b/g) + count(/\brun\(/g) + count(/Store\./g);
}

const files = FOLDERS.flatMap((f) => tsx(join(UI, f)));
const views = files.filter((f) => /View\.tsx$/.test(f));
const scanned = files.filter((f) => !/View\.tsx$/.test(f) && !SMART_DIALOGS.has(f));
const counts = (list: string[]) => Object.fromEntries(list.map((f) => [f, markers(readFileSync(join(UI, f), "utf8"))] as const).filter(([, n]) => n > 0));

describe("components are thin (stage 0, refactor 9.2)", () => {
  it("reads the files", () => expect(scanned.length).toBeGreaterThan(20));

  it("no file has more logic markers than FAT allows, and none outside FAT has any", () => {
    const now = counts(scanned);
    const worse = Object.entries(now).filter(([f, n]) => n > (FAT[f] ?? 0)).map(([f, n]) => `${f}: ${n} > ${FAT[f] ?? 0}`);
    expect(worse).toEqual([]);
  });

  it("FAT is current: a file that got thinner lowers its number", () => {
    const now = counts(scanned);
    const stale = Object.entries(FAT).filter(([f, n]) => (now[f] ?? 0) < n).map(([f, n]) => `${f}: FAT ${n}, now ${now[f] ?? 0}`);
    expect(stale).toEqual([]);
  });

  it("every *View.tsx has none", () => expect(counts(views)).toEqual({}));
});
