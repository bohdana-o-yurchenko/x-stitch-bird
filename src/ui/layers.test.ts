// The refactor's ratchet (docs/refactor-plan.md): counts per file of what a component shouldn't do. They may only go
// down: no listed file above its number, no total above its sum (code moved to a new file brings its count along).
// After lowering one: `UPDATE_LAYERS=1 pnpm exec vitest run src/ui/layers.test.ts` (it refuses to raise any).
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { describe, expect, it } from "vitest";

const UI = __dirname;
const BASELINE = join(UI, "layers.baseline.json");
/** A file longer than this is listed; a new one may not be. */
const LONG = 250;
/** Text, drawings and a worker's script: not code to split. */
const TEXT = /^(help\/content\.|landing\/art\.|install\/serviceWorker\.)/;

type Counts = Record<string, Record<string, number>>;

const all = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? all(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [relative(UI, p)] : [];
});
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const count = (src: string, ...res: RegExp[]) => res.reduce((n, re) => n + [...src.matchAll(re)].length, 0);
/** What a file takes from others (types left out). */
const imports = (src: string) => [...src.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gms)].map((m) => m[1]!);

/** `strict`: a file not listed may have none, whatever the total. */
const METRICS: Record<string, { of: (file: string) => boolean; count: (src: string, file: string) => number; strict?: boolean }> = {
  /** Editor, store and network calls inside a component. */
  logic: {
    of: (f) => f.endsWith(".tsx"),
    count: (s) => count(s, /^import\s+(?!type\b)[^;]*?from\s+["']@\/editor\/[^"']+["']/gm, /\b(?:useEditor|useEditorState|useCommand|useChange|showToast|fetch)\(/g, /\bed\./g, /\w+Store\./g),
  },
  /** A view that takes more than props: the editor's hooks, the mode, the platform, a connected component. */
  viewLeaks: {
    strict: true,
    of: (f) => f.endsWith("View.tsx"),
    count: (s) => imports(s).filter((i) => /(^|\/)hooks\/editor$|\/account\/mode$|^@\/platform\/|\/RoomDialog$|\/\w+(Section|App|Dialog)$/.test(i)).length,
  },
  /** The editor's store written from the ui, past the commands and actions. */
  storeWrites: { of: () => true, count: (s) => count(s, /\bstore\.setState\(/g) },
  /** Another folder's CSS module: the look is copied, not shared. */
  foreignCss: {
    of: () => true,
    count: (s, f) => imports(s).filter((i) => i.endsWith(".module.css") && dirname(normalize(join(dirname(f), i))) !== dirname(f)).length,
  },
  /** A button drawn by hand: the kit has Button, IconButton and the parts made of them. */
  rawButtons: { of: (f) => f.endsWith(".tsx"), count: (s) => count(s, /<button\b/g) },
  disables: { of: () => true, count: () => 0 },
  long: { strict: true, of: (f) => !TEXT.test(f), count: () => 0 },
};

function measure(): Counts {
  const out: Counts = Object.fromEntries(Object.keys(METRICS).map((m) => [m, {}]));
  for (const f of all(UI).filter((x) => !x.startsWith("kit/")).sort()) {
    const raw = readFileSync(join(UI, f), "utf8"), src = code(raw), lines = raw.split("\n").length - 1;
    for (const [name, m] of Object.entries(METRICS)) {
      if (!m.of(f)) continue;
      const n = name === "disables" ? count(raw, /eslint-disable/g) : name === "long" ? (lines > LONG ? lines : 0) : m.count(src, f);
      if (n) out[name]![f] = n;
    }
  }
  return out;
}

const now = measure();
if (process.env.UPDATE_LAYERS && !statSync(BASELINE, { throwIfNoEntry: false })) writeFileSync(BASELINE, `${JSON.stringify(now, null, 1)}\n`);
const before = JSON.parse(readFileSync(BASELINE, "utf8")) as Counts;

const sum = (c: Record<string, number>) => Object.values(c).reduce((a, n) => a + n, 0);
/** What got worse, in words. */
const worse = (name: string): string[] => {
  const was = before[name] ?? {}, is = now[name]!;
  const files = Object.entries(is).filter(([f, n]) => (f in was || METRICS[name]!.strict) && n > (was[f] ?? 0)).map(([f, n]) => `${f}: ${n} > ${was[f] ?? 0}`);
  return sum(is) > sum(was) && name !== "long" ? [...files, `total: ${sum(is)} > ${sum(was)}`] : files;
};

describe("the ui folder gets thinner, never fatter", () => {
  for (const name of Object.keys(METRICS)) it(`${name}: nothing above the baseline`, () => expect(worse(name)).toEqual([]));

  it("the baseline is current: what got better lowers its number", () => {
    if (process.env.UPDATE_LAYERS && Object.keys(METRICS).every((m) => !worse(m).length)) writeFileSync(BASELINE, `${JSON.stringify(now, null, 1)}\n`);
    else expect(before).toEqual(now);
  });
});
