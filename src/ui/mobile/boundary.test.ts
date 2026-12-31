import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * mobile plan 2.3: the phone's and tablet's screens (`src/ui/mobile/**`) lay out what the laptop's pages also use —
 * they may import the kit, the layout-neutral common parts, hooks (`use*.ts`) and the stores, core, persistence and
 * platform; never a desktop page's component. (A rule here, not a convention: copying a page's logic is how two
 * data paths start.)
 */

const ROOT = "src/ui";
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) ? [p] : [];
});

/** A relative import's target inside src/ui, as folder/file; null for anything else. */
function target(from: string, spec: string): { folder: string; file: string } | null {
  const rel = spec.startsWith("@/ui/") ? spec.slice(1 + "@/".length) : spec.startsWith(".") ? join(from, "..", spec) : null;
  if (!rel) return null;
  const parts = rel.replace(/^src\/ui\//, "").replace(/^ui\//, "").split("/").filter(Boolean);
  return parts.length >= 2 ? { folder: parts[0]!, file: parts.slice(1).join("/") } : { folder: parts[0] ?? "", file: "" };
}

/** What a screen may take from another folder of src/ui. */
const NEUTRAL = new Set(["kit", "hooks", "mobile", "i18n"]);
/** Common parts that know the app but not a page's layout. */
const COMMON_OK = /^(Async|Icon|NotFound|PageToast|DateField|SearchField|BrandField|ColourCell|SymbolGlyph|Tiles|ListRow|ListHead|usage|source|exportItems|specialName|syncMoments|widgets|SyncStatus|RoomDialog|Tooltips|StorageMeter|TimeSpent|useFormat|FabricPicker|ColourPickList|MaterialPanel|UsesList|InUseRow|LogButton|DeviceSection|SyncPanelSection|BuyButtons|Facts|Figures|FocusRow|Group|LinkRow|LogToday|ProjectLine|StatusSelect|StatusSign|AmountRow|ColourTable|CopyCode|GetRow|HuePicker|MaterialTile|NoteSign|OrderButton|OwnStock|QuickFilters|ReadinessStrip|StateCell)(\.tsx?)?$/;
/** Logic files of a page's folder: hooks, the edits, changes, scroll memory. */
const LOGIC = /(^|\/)(use[A-Z]\w*|\w+Edits|changes|keptScroll|projectHref|projectPhoto|ProjectMenuSection|titles|mode|appTheme|Charts|progressFile|UsageCardsView|InstallApp|EditorLink|LanguageSwitch|ThemePick|PageGuard|SessionExpiredHost|Celebration|ChangelogDialog|DeleteAccountDialog|NewProjectDialog|SignInDialog)\.tsx?$/;

describe("src/ui/mobile imports no desktop page component", () => {
  const found = files(join(ROOT, "mobile")).flatMap((f) => {
    const src = readFileSync(f, "utf8");
    return [...src.matchAll(/^(?:import|export)[^;]*?from\s+["']([^"']+)["']/gms)].map((m) => ({ f, spec: m[1]! }));
  });

  it("every import is the kit, a hook or logic file, a neutral common part, or outside src/ui", () => {
    const bad = found.filter(({ f, spec }) => {
      const t = target(f, spec);
      if (!t || NEUTRAL.has(t.folder) || t.folder === "") return false;
      if (t.folder === "common") return !COMMON_OK.test(t.file);
      if (/\.css$/.test(t.file)) return true;
      return !LOGIC.test(`${t.folder}/${t.file}.ts`) && !LOGIC.test(`${t.folder}/${t.file}`);
    });
    expect(bad.map((b) => `${b.f}: ${b.spec}`)).toEqual([]);
  });
});
