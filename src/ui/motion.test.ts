// B65: one set of animations. Outside src/ui/kit no stylesheet defines its own: no @keyframes, no `animation: …` but
// `none`, and every transition timed by the tokens (--dur-*). New motion goes into the kit's set (motion.module.css).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const UI = join(__dirname);
/** Kept on purpose (docs/archive/b65-audit.md): the finished project's celebration — a one-off, its own bounce. */
const ALLOWED_KEYFRAMES = new Set(["projects/finishing.module.css:celebrateIn", "projects/finishing.module.css:celebratePop"]);

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "kit" ? [] : cssFiles(p);
    return n.endsWith(".css") ? [p] : [];
  });
}

describe("motion lives in the kit (B65)", () => {
  const files = cssFiles(UI).map((p) => ({ name: relative(UI, p), text: readFileSync(p, "utf8") }));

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
});
