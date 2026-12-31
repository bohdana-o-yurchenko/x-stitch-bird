// One set of animations (DESIGN.md, Motion). Outside src/ui/kit no stylesheet defines its own: no @keyframes, no
// `animation: …` but `none`, every transition timed by the tokens (--dur-*), no `.animate()` in a script. New motion goes
// into the kit's set (motion.module.css, motion.ts), and the set keeps its own rules: the times and the ways are the
// tokens', the kit's scripts have the same ones, at rest nothing has a transform, reduced motion only fades.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { wayTo } from "./kit/dialogGround";
import { cornerBy } from "./kit/ground";
import { CALM, DUR, EASE, snapFor, threadFrames, WAY } from "./kit/motion";
import { keepOrder } from "./kit/Moving";

const UI = join(__dirname);
const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height }) as DOMRect;

function filesOf(dir: string, ends: RegExp): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "kit" ? [] : filesOf(p, ends);
    return ends.test(n) ? [p] : [];
  });
}

describe("motion lives in the kit", () => {
  const files = filesOf(UI, /\.css$/).map((p) => ({ name: relative(UI, p), text: readFileSync(p, "utf8") }));

  it("reads the stylesheets", () => expect(files.length).toBeGreaterThan(30));

  it("no @keyframes outside src/ui/kit", () => {
    const found = files.flatMap((f) => [...f.text.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => `${f.name}:${m[1]}`));
    expect(found).toEqual([]);
  });

  it("no animation outside src/ui/kit but `none`", () => {
    const found = files.flatMap((f) => [...f.text.matchAll(/animation:\s*([^;]+);/g)].map((m) => ({ f: f.name, v: m[1]!.trim() })))
      .filter(({ v }) => v !== "none")
      .map(({ f, v }) => `${f}: ${v}`);
    expect(found).toEqual([]);
  });

  it("every transition outside src/ui/kit is timed by the tokens", () => {
    const found = files.flatMap((f) => [...f.text.matchAll(/transition:\s*([^;]+);/g)].map((m) => ({ f: f.name, v: m[1]!.trim() })))
      .filter(({ v }) => v !== "none" && /\d(m?s)\b/.test(v))
      .map(({ f, v }) => `${f}: ${v}`);
    expect(found).toEqual([]);
  });

  it("no script moves things by itself (`.animate()`)", () => {
    const found = filesOf(UI, /\.tsx?$/).filter((p) => !p.endsWith(".test.ts") && /\.animate\(/.test(readFileSync(p, "utf8"))).map((p) => relative(UI, p));
    expect(found).toEqual([]);
  });
});

describe("the set", () => {
  const set = readFileSync(join(UI, "kit/motion.module.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const globals = readFileSync(join(UI, "../app/globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const calmAt = globals.indexOf("@media (prefers-reduced-motion: reduce)");
  /** A token's value; `calm`: under reduced motion. `var(--other)` is followed. */
  const token = (name: string, calm = false): string | undefined => {
    const v = (calm ? globals.slice(calmAt) : globals.slice(0, calmAt)).match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();
    const other = v?.match(/^var\((--[\w-]+)\)$/)?.[1];
    return other ? token(other, calm) : v;
  };
  /** `.popIn` → its `animation` value. */
  const animations = new Map([...set.matchAll(/\.(\w+)\s*\{[^{}]*?animation:\s*([^;]+);/g)].filter((m) => m[2] !== "none").map((m) => [m[1]!, m[2]!]));
  const keyframes = new Map([...set.matchAll(/@keyframes\s+(\w+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map((m) => [m[1]!, m[2]!]));

  it("has every motion a class is enough for; what opens, rows, steps and numbers are the kit's scripts", () => {
    expect([...animations.keys()].sort()).toEqual(["done", "fadeIn", "flash", "nudge", "popIn", "pulse", "riseIn", "sheetIn", "signIn", "slideBack", "slideIn"]);
    for (const c of ["after", "draw", "glide", "tint", "unfold", "unfolded"]) expect(set).toMatch(new RegExp(`^\\.${c}\\b`, "m"));
  });

  it("times are the tokens', the same in motion.ts", () => {
    for (const [step, ms] of Object.entries(DUR)) expect(token(`--dur-${step}`), step).toBe(`${ms}ms`);
    expect([token("--dur-in"), token("--dur-in-slow"), token("--dur-out-slow")]).toEqual(["230ms", "380ms", "230ms"]);
    const byHand = [...animations].filter(([, v]) => !v.includes("var(--dur-")).map(([k]) => k);
    expect(byHand.sort()).toEqual(["done", "pulse"]);
  });

  it("the curves and the ways are the tokens' too", () => {
    const numbers = (v?: string) => (v?.match(/-?[\d.]+/g) ?? []).map(Number);
    for (const [name, curve] of Object.entries(EASE)) expect(numbers(token(`--ease-${name}`)), name).toEqual(numbers(curve));
    const tokens = { popX: "--pop-x", popY: "--pop-y", sign: "--sign-from", rise: "--rise-by", slide: "--slide-by", press: "--press" };
    for (const [way, name] of Object.entries(tokens)) expect(numbers(token(name)), way).toEqual([WAY[way as keyof typeof WAY]]);
  });

  it("what came holds nothing at rest", () => {
    for (const [name, v] of animations) if (/In$|Back$/.test(name)) expect(v, name).toMatch(/ backwards$/);
  });

  it("only opacity and movement, but the flash, the pulse and ✓ being drawn", () => {
    const props = [...keyframes].filter(([k]) => !["flash", "pulse", "draw"].includes(k)).flatMap(([, body]) => [...body.matchAll(/([\w-]+):/g)].map((m) => m[1]!));
    expect([...new Set(props)].sort()).toEqual(["animation-timing-function", "opacity", "scale", "transform", "translate"]);
  });

  it("reduced motion: fades of 80 and 60 ms, no way to go", () => {
    expect([token("--dur-in", true), token("--dur-in-slow", true)]).toEqual([`${CALM.in}ms`, `${CALM.in}ms`]);
    expect([token("--dur-out", true), token("--dur-out-slow", true)]).toEqual([`${CALM.out}ms`, `${CALM.out}ms`]);
    for (const t of ["press", "fast", "base", "slow", "chart"]) expect(token(`--dur-${t}`, true), t).toBe("1ms");
    const ways = new Set([...set.matchAll(/var\((--(?!dur|ease|accent|from|flash)[\w-]+)/g)].map((m) => m[1]!));
    expect(Object.fromEntries([...ways].sort().map((w) => [w, token(w, true)]))).toEqual({
      "--come-by": "0px", "--edge-by": "0%", "--edge-opacity": "0", "--nudge-by": "0px", "--pop-x": "1", "--pop-y": "1", "--rise-by": "0px", "--sign-from": "1", "--slide-by": "0px",
    });
  });

  it("a pop grows from the point next to the middle of its button", () => {
    const menu = rect(100, 40, 240, 130);
    expect(cornerBy(menu, rect(100, 0, 120, 34))).toBe("25% 0%");
    expect(cornerBy(menu, rect(300, 0, 40, 34))).toBe("92% 0%");
    expect(cornerBy(menu, rect(100, 180, 120, 34))).toBe("25% 100%");
    expect(cornerBy(menu, undefined)).toBe("50% 0%");
  });

  it("a dialog comes from the middle of its button, never smaller than an eighth nor larger than half", () => {
    const box = { left: 400, top: 200, width: 500, height: 300 };
    expect(wayTo(box, { left: 100, top: 100, width: 100, height: 34 })).toEqual({ x: -500, y: -233, scale: 0.2 });
    expect(wayTo(box, { left: 640, top: 340, width: 20, height: 20 })).toEqual({ x: 0, y: 0, scale: 0.12 });
    expect(wayTo(box, { left: 0, top: 340, width: 1300, height: 20 }).scale).toBe(0.5);
  });

  it("the tint starts where the one before is, in its size, and ends in its own place: its front end first", () => {
    const way = threadFrames({ left: 10, top: 5, width: 60, height: 34 }, { left: 90, top: 5, width: 100, height: 34 }, { width: 94, height: 28 });
    expect(way[0]).toEqual({ opacity: 1, transform: "translate(-80px, 0px)", width: "54px", height: "28px" });
    expect(way[way.length - 1]).toEqual({ opacity: 1, transform: "translate(0px, 0px)", width: "94px", height: "28px" });
    // halfway it is longer than either: pulled
    const widths = way.map((f) => parseFloat(f.width as string));
    expect(Math.max(...widths)).toBeGreaterThan(130);
    const right = way.map((f, i) => Number(/translate\((-?[\d.]+)px/.exec(f.transform as string)![1]) + widths[i]!);
    expect(right.findIndex((x) => x > 93.9)).toBeLessThan(way.length * 0.75);
  });

  it("back to the left the left end is the front one", () => {
    const way = threadFrames({ left: 90, top: 0, width: 50, height: 30 }, { left: 0, top: 0, width: 50, height: 30 }, { width: 50, height: 30 });
    const mid = way[12]!, x = Number(/translate\((-?[\d.]+)px/.exec(mid.transform as string)![1]);
    expect(x).toBeLessThan(15);
    expect(x + parseFloat(mid.width as string)).toBeGreaterThan(80);
  });

  it("a row goes 4 % too far on a short way, never more than 4 px on a long one", () => {
    expect(snapFor(60)).toBe(EASE.snap);
    expect(snapFor(900)).toBe("cubic-bezier(0.32, 1.036, 0.6, 1)");
  });

  it("the row that passes the others is known: they keep their order without it", () => {
    expect([...keepOrder(["a", "b", "c", "d"], ["b", "c", "d", "a"])].sort()).toEqual(["b", "c", "d"]);
    expect([...keepOrder(["a", "b", "c", "d"], ["d", "a", "b", "c"])].sort()).toEqual(["a", "b", "c"]);
    expect([...keepOrder(["a", "b", "c"], ["a", "x", "c"])].sort()).toEqual(["a", "c"]);
    expect([...keepOrder([], ["a"])]).toEqual([]);
  });
});
