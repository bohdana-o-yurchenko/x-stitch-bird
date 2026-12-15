// Stage 0 (docs/stage0-thin-views-plan.md): the stitching side's components are thin views over logic hooks.
// A ratchet: a file's "logic markers" (store / editor calls, useChange, showToast, run(…)) may only go down.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const UI = __dirname;

/** The stitching side's folders; the designer side (editor, Patterns, stitches…) is not in scope. */
const FOLDERS = ["projects", "stash", "threads", "fabrics"];
const SINGLE = ["account/AccountApp.tsx", "account/UsageCards.tsx", "common/SyncStatus.tsx"];
/** Belongs to the designer side. */
const OUT_OF_SCOPE = new Set(["threads/PatternUsesForm.tsx"]);
/** Smart dialogs keep their own draft and save themselves. */
const SMART_DIALOGS = new Set([
  "projects/NewProjectDialog.tsx",
  "projects/FinishDialog.tsx",
  "projects/Share.tsx",
  "projects/Celebration.tsx",
  "projects/SubDialog.tsx",
  "threads/ThreadDialog.tsx",
  "fabrics/FabricDialog.tsx",
  "fabrics/FabricPickDialog.tsx",
]);

/** Markers per file at the baseline (98fa287). Each task lowers its files' numbers; a file not listed has none. */
const FAT: Record<string, number> = {
  "projects/BuyLists.tsx": 14,
  "projects/Diary.tsx": 11,
  "projects/Progress.tsx": 12,
  "projects/ProjectFiles.tsx": 2,
  "projects/ProjectGroups.tsx": 6,
  "projects/ProjectInfo.tsx": 2,
  "projects/ProjectPage.tsx": 9,
  "projects/ProjectsApp.tsx": 4,
  "projects/parts.tsx": 10,
  "stash/AmountField.tsx": 4,
  "stash/LateOrders.tsx": 4,
  "stash/ShopControls.tsx": 14,
  "stash/StashControls.tsx": 4,
  "stash/StashFile.tsx": 6,
  "stash/StashManager.tsx": 17,
  "threads/ColourPanel.tsx": 2,
  "threads/Presets.tsx": 1,
  "threads/ThreadList.tsx": 2,
  "threads/ThreadsApp.tsx": 1,
  "fabrics/FabricsApp.tsx": 1,
  "common/SyncStatus.tsx": 20,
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

const files = [...FOLDERS.flatMap((f) => tsx(join(UI, f))), ...SINGLE].filter((f) => !OUT_OF_SCOPE.has(f));
const views = files.filter((f) => /View\.tsx$/.test(f));
const scanned = files.filter((f) => !/(View|Section)\.tsx$/.test(f) && !SMART_DIALOGS.has(f));
const counts = (list: string[]) => Object.fromEntries(list.map((f) => [f, markers(readFileSync(join(UI, f), "utf8"))] as const).filter(([, n]) => n > 0));

describe("the stitching side is thin (stage 0)", () => {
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
