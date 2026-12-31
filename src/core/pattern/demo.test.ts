import { describe, expect, it } from "vitest";
import { parsePattern } from "../formats/json/parse";
import { serializePattern } from "../formats/json/serialize";
import { specialDef } from "../specials/specials";
import { partialKind } from "../stitches/partialKinds";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { demoPattern } from "./demo";
import { groupsIn } from "./groups";
import { sameSymbol } from "./keyEntries";
import { resolveColor } from "./resolve";
import { STORK, STORK_W } from "./stork";

describe("the start design (SPEC §15.53)", () => {
  const demo = demoPattern(ALL_SYMBOLS, "Лелека");
  const entries = demo.key.slice(1).map((e) => e!);
  const { stitches, beads, partials, segments, knots, specials } = demo.layers;

  it("is the canvas's stork, 112 × 126, with as many of each stitch as drawn there", () => {
    expect([demo.name, demo.w, demo.h]).toEqual(["Лелека", 112, 126]);
    expect(STORK.every((r) => r.length <= STORK_W && /^[.SKReChbn]*$/.test(r))).toBe(true);
    const of = (k: number) => stitches.filter((s) => s === k).length;
    expect(entries.map((e, i) => [e.src, e.t, of(i + 1)]).filter(([, , n]) => n)).toEqual([
      ["dmc:310", "thread", 1402], ["dmc:321", "thread", 238], ["dmc:3846", "thread", 180], ["blend:sun", "thread", 704], ["dmc:3846", "thread", 240], ["combo:eye", "combo", 1],
    ]);
    expect([beads.filter(Boolean).length, [...partials.values()].flat().length, segments.length, knots.length, specials.length]).toEqual([18, 58, 14, 122, 1]);
  });

  it("has every kind of stitch, each entry used, with a symbol of its own and a colour that resolves", () => {
    expect(new Set(entries.map((e) => e.t))).toEqual(new Set(["thread", "combo", "bead", "back", "knot", "special"]));
    expect(entries.some((e) => e.src.startsWith("blend:"))).toBe(true);
    expect(entries.some((e) => e.t === "thread" && e.st === "half")).toBe(true);
    expect(new Set([...partials.values()].flat().map((p) => p.kind))).toEqual(new Set(["threeQuarter", "quarter", "petite"]));
    expect(groupsIn(demo)).toEqual(expect.arrayContaining(["crosses", "backstitch", "beads", "specials"]));
    const used = new Set([...stitches, ...beads, ...[...partials.values(), segments, knots, specials].flat().map((s) => s.k)]);
    entries.forEach((e, i) => {
      expect(used.has(i + 1)).toBe(true);
      expect(resolveColor(demo, e.src)).toBeDefined();
      expect(entries.some((o, j) => j !== i && sameSymbol(o, e))).toBe(false);
    });
  });

  it("nothing lies on anything else: partial stitches fit their cell, the heart is whole on the chart", () => {
    for (const [at, list] of partials) {
      expect(stitches[at]).toBe(0);
      const slots = list.map((p) => partialKind(p.kind).slots(p.corner));
      expect(slots.reduce((a, b) => a | b)).toBe(slots.reduce((a, b) => a + b));
    }
    for (const k of knots) expect(stitches[Math.floor(k.y) * demo.w + Math.floor(k.x)]).toBe(0);
    const [heart] = specials, def = specialDef(demo, heart!.def)!;
    expect([heart!.w, heart!.h]).toEqual([def.w, def.h]);
    expect(heart!.x + heart!.w).toBeLessThanOrEqual(demo.w);
  });

  it("comes back the same from a saved file", () => {
    const { pattern } = parsePattern(JSON.parse(JSON.stringify(serializePattern(demo))), ALL_SYMBOLS);
    expect(serializePattern(pattern)).toEqual(serializePattern(demo));
  });
});
