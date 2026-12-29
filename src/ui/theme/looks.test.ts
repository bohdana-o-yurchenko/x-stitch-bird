// The ten looks of src/app/globals.css, read as the browser would: words at least 4.5 : 1 on every ground they stand
// on, the edges of controls 3 : 1; and nothing of a look reaches the chart (floss, fabric, symbols, grid).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { deltaE2000, hexToRgb, rgbToHex, rgbToLab } from "@/core/color/colorMath";
import { DEFAULT_FABRIC } from "@/core/pattern/createPattern";
import { defaultCanvasTheme } from "@/render/theme";
import { DEFAULT_GROUND, DEFAULT_LOOK, LOOKS, lookShade, type Look } from "@/core/looks";

const SRC = join(__dirname, "../..");
const css = readFileSync(join(SRC, "app/globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

type Rgba = [number, number, number, number];
type Tokens = Record<string, string>;

/** Does a selector apply to <html> in this look, on a laptop? */
function applies(selector: string, look: Look): boolean {
  if (selector === ":root") return true;
  if (selector === "[data-theme]") return look !== DEFAULT_LOOK;
  const m = /^\[data-theme(\$?)="([^"]+)"\]$/.exec(selector);
  return !!m && (m[1] ? look.endsWith(m[2]!) : look === m[2]);
}

/** Every token of a look, later rules over earlier ones. */
function tokensOf(look: Look): Tokens {
  const out: Tokens = {};
  for (const m of css.replace(/@(media|supports)[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "").matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (!m[1]!.split(",").some((s) => applies(s.trim(), look))) continue;
    for (const d of m[2]!.matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[d[1]!] = d[2]!.trim();
  }
  return out;
}

/** The parts of a function's arguments, split at its own commas. */
function args(s: string): string[] {
  const out = [""];
  let depth = 0;
  for (const c of s) {
    if (c === "," && !depth) out.push("");
    else {
      depth += c === "(" ? 1 : c === ")" ? -1 : 0;
      out[out.length - 1] += c;
    }
  }
  return out.map((a) => a.trim());
}

function colour(value: string, t: Tokens): Rgba {
  const v = value.trim();
  const ref = /^var\((--[\w-]+)\)$/.exec(v);
  if (ref) {
    if (!t[ref[1]!]) throw new Error(`no token ${ref[1]}`);
    return colour(t[ref[1]!]!, t);
  }
  if (v === "transparent") return [0, 0, 0, 0];
  if (/^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(1) as Rgba;
  const rgba = /^rgba?\(([^)]+)\)$/.exec(v);
  if (rgba) return rgba[1]!.split(",").map(Number).concat(1).slice(0, 4) as Rgba;
  const mix = /^color-mix\(in srgb,(.+)\)$/.exec(v);
  if (mix) {
    const [first, second] = args(mix[1]!) as [string, string];
    const p = /^(.+?)\s+([\d.]+)%$/.exec(first)!;
    const a = colour(p[1]!, t), b = colour(second, t), w = Number(p[2]) / 100;
    const alpha = a[3] * w + b[3] * (1 - w);
    return [0, 1, 2].map((i) => (a[i]! * a[3] * w + b[i]! * b[3] * (1 - w)) / (alpha || 1)).concat(alpha) as Rgba;
  }
  throw new Error(`can't read the colour ${v}`);
}

const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3])).concat(1) as Rgba;
const luminance = (c: Rgba) => [0, 1, 2].map((i) => c[i]! / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i]!, 0);
function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Where words stand: the tokens of today and the old names the pages not yet redesigned use. */
const GROUNDS = ["--bg", "--float", "--panel", "--p-deep", "--fill", "--fill-solid", "--field", "--surface2", "--sel", "--surface", "--stage", "--sel2", "--warn-bg"];
const WORDS = ["--ink", "--muted", "--accent", "--danger", "--success", "--accent2"];
/** Words with a ground of their own. */
const PAIRS: [string, string][] = [["--on-accent", "--accent"], ["--on-danger", "--danger"], ["--on-strong", "--strong"], ["--on-chosen", "--chosen"], ["--on-accent", "--accent2"], ["--muted-on-sel", "--sel"], ["--on-warn", "--warn"], ["--ink", "--danger-bg"], ["--danger", "--danger-bg"], ["--success", "--success-bg"], ["--ink", "--on-soft"]];

describe.each(LOOKS)("the look %s", (look) => {
  const t = tokensOf(look);
  const page = colour("var(--bg)", t);
  const solid = (name: string) => over(colour(`var(${name})`, t), page);

  it("has words of at least 4.5 : 1 on every ground", () => {
    const pairs = [...WORDS.flatMap((w) => GROUNDS.map((g): [string, string] => [w, g])), ...PAIRS];
    const low = pairs.map(([w, g]) => ({ pair: `${w} on ${g}`, r: contrast(solid(w), solid(g)) })).filter((p) => p.r < 4.5);
    expect(low).toEqual([]);
  });

  it("has red words of at least 4.5 : 1 on a button of a soft ground: they take 8 % ink there, 39 % under the pointer", () => {
    const red = (ink: number) => over(colour(`color-mix(in srgb, var(--ink) ${ink}%, var(--danger))`, t), page);
    expect(contrast(red(8), solid("--on-soft"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(red(39), over(colour("color-mix(in srgb, var(--ink) 9%, var(--on-soft))", t), page))).toBeGreaterThanOrEqual(4.5);
  });

  it("has edges of controls and the focus ring of at least 3 : 1", () => {
    const low = ["--outline", "--accent"].flatMap((e) => ["--bg", "--float", "--panel", "--p-deep", "--fill"].map((g) => ({ pair: `${e} on ${g}`, r: contrast(solid(e), solid(g)) }))).filter((p) => p.r < 3);
    expect(low).toEqual([]);
  });

  it("never uses pure white or black for its grounds and words", () => {
    for (const n of [...GROUNDS, ...WORDS]) expect(["255,255,255", "0,0,0"], n).not.toContain(solid(n).slice(0, 3).map(Math.round).join());
  });

  it("has a cloth on which black and white floss, the symbols and the grid are told apart (findings G8)", () => {
    const cloth = tokensOf(look)["--chart-cloth"]!, lab = (hex: string) => rgbToLab(hexToRgb(hex)), far = (hex: string, from = cloth) => deltaE2000(lab(hex), lab(from));
    /** How far a line of the grid is from a cloth it lies on. */
    const line = (rgba: string, on = cloth) => {
      const [r, g, b, a] = rgba.match(/[\d.]+/g)!.map(Number) as Rgba, under = hexToRgb(on);
      return far(rgbToHex([r, g, b].map((v, i) => v * a + under[i]! * (1 - a))), on);
    };
    const { major, minor } = defaultCanvasTheme.grid;
    expect(far("#ffffff"), "B5200").toBeGreaterThan(7);
    expect(far("#000000"), "310").toBeGreaterThan(70);
    expect(far(defaultCanvasTheme.symbols.darkInk), "a symbol").toBeGreaterThan(60);
    // as good as on the cream they have always been on
    expect(line(major) / line(major, DEFAULT_FABRIC), "the bold lines").toBeGreaterThan(0.8);
    expect(line(minor) / line(minor, DEFAULT_FABRIC), "the thin lines").toBeGreaterThan(0.8);
  });

  it("says whether it is light or dark", () => {
    const dark = lookShade(look) === "dark";
    expect(luminance(page) < 0.1).toBe(dark);
    const schemes = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.split(",").some((s) => applies(s.trim(), look))).flatMap((m) => [...m[2]!.matchAll(/color-scheme:\s*(\w+)/g)].map((x) => x[1]));
    expect(schemes.at(-1)).toBe(dark ? "dark" : "light");
  });
});

it("the window before the first paint has the default look's page colour", () => expect(tokensOf(DEFAULT_LOOK)["--bg"]).toBe(DEFAULT_GROUND));

describe("a look never reaches the chart", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });

  it("the code that draws floss, fabric and symbols reads no colour of the page", () => {
    const found = [...files(join(SRC, "render")), ...files(join(SRC, "core"))].filter((p) => /getComputedStyle|var\(--/.test(readFileSync(p, "utf8")));
    expect(found).toEqual([]);
  });

  it("only the stage, the rulers and the marks follow it", async () => {
    const { chromeColours } = await import("@/platform/themeColours");
    const root = {};
    Object.assign(globalThis, { document: { documentElement: root }, getComputedStyle: () => ({ getPropertyValue: (n: string) => ` ${n} ` }) });
    try {
      expect(chromeColours()).toEqual({ stage: "--stage", rulerBackground: "--bg", rulerText: "--muted", rulerLine: "--line", accent: "--accent" });
    } finally {
      Reflect.deleteProperty(globalThis, "document");
      Reflect.deleteProperty(globalThis, "getComputedStyle");
    }
  });

  it("no stylesheet names a look", () => {
    const sheets = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? sheets(p) : n.endsWith(".css") && n !== "globals.css" ? [p] : [];
    });
    expect(sheets(SRC).filter((p) => /data-theme(?!-)|prefers-color-scheme/.test(readFileSync(p, "utf8")))).toEqual([]);
  });
});
