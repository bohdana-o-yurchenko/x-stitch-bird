// One set of animations (DESIGN.md, Motion). Outside src/ui/kit no stylesheet defines its own: no @keyframes, no
// `animation: …` but `none`, every transition timed by the tokens (--dur-*), no `.animate()` in a script. New motion goes
// into the kit's set (motion.module.css, motion.ts), and the set keeps its own rules: the times and the ways are the
// tokens', "Out" has its own keyframes, at rest nothing has a transform, reduced motion only fades.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { CALM, DUR, glideFrames } from "./kit/motion";
import { popCorner } from "./kit/usePopover";

const UI = join(__dirname);
/** Kept on purpose (docs/archive/b65-audit.md): the finished project's celebration — a one-off, its own bounce. */
const ALLOWED_KEYFRAMES = new Set(["projects/finishing.module.css:celebrateIn", "projects/finishing.module.css:celebratePop"]);

/** A script that still moves something by hand: the diary's row that was gone to. Its lane takes `motion.flash`. */
const ALLOWED_ANIMATE = ["projects/ProgressCardView.tsx"];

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
    const found = files.flatMap((f) => [...f.text.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => `${f.name}:${m[1]}`)).filter((k) => !ALLOWED_KEYFRAMES.has(k));
    expect(found).toEqual([]);
  });

  it("no animation outside src/ui/kit but `none` (and the celebration's)", () => {
    const found = files.flatMap((f) => [...f.text.matchAll(/animation:\s*([^;]+);/g)].map((m) => ({ f: f.name, v: m[1]!.trim() })))
      .filter(({ f, v }) => v !== "none" && !(f === "projects/finishing.module.css" && /^celebrate/.test(v)))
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
    expect(found).toEqual(ALLOWED_ANIMATE);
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

  it("has every motion of the board", () => {
    expect([...animations.keys()].sort()).toEqual(["done", "fadeIn", "fadeOut", "flash", "nudge", "popIn", "popOut", "pulse", "riseIn", "riseOut", "sheetIn", "sheetOut", "sideIn", "sideOut", "signIn", "slideBack", "slideIn"]);
    for (const c of ["after", "fromLeft", "glide", "tint", "unfold", "unfolded"]) expect(set).toMatch(new RegExp(`^\\.${c}\\b`, "m"));
  });

  it("times are the tokens', the same in motion.ts", () => {
    for (const [step, ms] of Object.entries(DUR)) expect(token(`--dur-${step}`), step).toBe(`${ms}ms`);
    expect([token("--dur-in"), token("--dur-in-slow"), token("--dur-out-slow")]).toEqual(["200ms", "320ms", "200ms"]);
    const byHand = [...animations].filter(([, v]) => !v.includes("var(--dur-")).map(([k]) => k);
    expect(byHand.sort()).toEqual(["done", "pulse"]);
  });

  it("what goes has keyframes of its own (the same ones, reversed, wouldn't play after a change of class)", () => {
    for (const [name, v] of animations) expect(v.split(" ")[0], name).toBe(name);
    expect(set).not.toMatch(/\breverse\b/);
  });

  it("what came holds nothing at rest; what goes stays gone", () => {
    for (const [name, v] of animations) {
      if (/In$|Back$/.test(name)) expect(v, name).toMatch(/ backwards$/);
      if (/Out$/.test(name)) expect(v, name).toMatch(/ both$/);
    }
  });

  it("only opacity and movement, but the flash and the pulse", () => {
    const props = [...keyframes].filter(([k]) => k !== "flash" && k !== "pulse").flatMap(([, body]) => [...body.matchAll(/([\w-]+):/g)].map((m) => m[1]!));
    expect([...new Set(props)].sort()).toEqual(["opacity", "scale", "transform", "translate"]);
  });

  it("reduced motion: fades of 80 and 60 ms, no way to go", () => {
    expect([token("--dur-in", true), token("--dur-in-slow", true)]).toEqual([`${CALM.in}ms`, `${CALM.in}ms`]);
    expect([token("--dur-out", true), token("--dur-out-slow", true)]).toEqual([`${CALM.out}ms`, `${CALM.out}ms`]);
    for (const t of ["fast", "base", "slow", "chart"]) expect(token(`--dur-${t}`, true), t).toBe("1ms");
    const ways = new Set([...set.matchAll(/var\((--(?!dur|ease|accent|from|side)[\w-]+)/g)].map((m) => m[1]!));
    expect(Object.fromEntries([...ways].sort().map((w) => [w, token(w, true)]))).toEqual({
      "--edge-by": "0%", "--edge-opacity": "0", "--nudge-by": "0px", "--pop-from": "1", "--rise-by": "0px", "--sign-from": "1", "--slide-by": "0px",
    });
  });

  it("a pop grows from the corner next to its button", () => {
    expect(popCorner({ top: 40, left: 10 })).toBe("0 0");
    expect(popCorner({ top: 40, right: 10 })).toBe("100% 0");
    expect(popCorner({ bottom: 40, left: 10 })).toBe("0 100%");
    expect(popCorner({ bottom: 40, right: 10 })).toBe("100% 100%");
  });

  it("the tint starts where the one before is, in its size, and ends in its own place", () => {
    const [from, to] = glideFrames({ left: 10, top: 5, width: 60, height: 34 }, { left: 90, top: 5, width: 100, height: 34 }, { width: 94, height: 28 });
    expect(from).toEqual({ opacity: 1, transform: "translate(-80px, 0px)", width: "54px", height: "28px" });
    expect(to).toEqual({ opacity: 1, transform: "translate(0px, 0px)", width: "94px", height: "28px" });
  });
});
