import { describe, expect, it } from "vitest";
import { fixtureJson, fixtureText } from "../../../tests/support/fixtures";
import { shoppingList } from "../calculator/shopping";
import { parsePattern } from "../formats/json/parse";
import { importOxs } from "../formats/oxs/importOxs";
import { needsOf, onFabric, type ProjectFabric } from "../projects/projects";
import { oxsSuite } from "../readerCheck/oxsSuite";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { demoPattern } from "./demo";
import { headerColourIds, listingOf, needsFromHeader, patternHeader } from "./header";
import type { Pattern } from "./types";

/*
 * B68 §16.2 A (W2): a project's needs from its pattern's header equal its needs from the document — for every fixture
 * pattern, on its own fabric and on a project's — and the header survives being stored as JSON.
 */

const FIXTURES: [string, () => Pattern][] = [
  ["demo", () => demoPattern(ALL_SYMBOLS, "Stork")],
  ["1.json", () => parsePattern(fixtureJson("1.json"), ALL_SYMBOLS).pattern],
  ["1.oxs", () => importOxs(fixtureText("1.oxs"), ALL_SYMBOLS).pattern],
  ["xbird-v1", () => parsePattern(fixtureJson("xbird-v1.xbird"), ALL_SYMBOLS).pattern],
  ["xbird-v1.3.0", () => parsePattern(fixtureJson("xbird-v1.3.0.xbird"), ALL_SYMBOLS).pattern],
  ["the .oxs showcase (every kind of stitch)", () => oxsSuite().pattern],
];
const FABRICS: [string, ProjectFabric | undefined][] = [
  ["its own fabric", undefined],
  ["as the pattern", { from: "kit" }],
  ["18 count", { from: "kit", count: 18 }],
  ["plastic canvas", { from: "kit", base: "plastic", count: 14 }],
  ["a real fabric", { from: "stash", ref: "fabric:zweigart-3835/101", name: "Lugana", count: 12.5 }],
  ["a wooden base, its own thickness", { from: "own", base: "wood", count: 16 }],
  ["a thicker one on fabric", { from: "kit", count: 16, thickness: 1.5 }],
];

describe("a pattern's header", () => {
  it.each(FIXTURES)("%s: needs from the header = needs from the document, on any fabric", (_, make) => {
    const p = make();
    const stored = JSON.parse(JSON.stringify(patternHeader(p)));
    for (const [, fabric] of FABRICS) {
      const q = onFabric(p, fabric);
      expect(needsFromHeader(stored, fabric)).toEqual(needsOf(q, shoppingList(q)));
    }
  });

  it.each(FIXTURES)("%s: its colours are the key's", (_, make) => {
    const p = make();
    const used = new Set<string>();
    for (const e of p.key) if (e) used.add(e.src);
    const ids = headerColourIds(patternHeader(p));
    // the key's colours that the chart uses — each, with a blend's and a floss + bead's parts
    for (const u of patternHeader(p).uses) expect(ids.has(u.e.src)).toBe(true);
    for (const id of ids) expect(used.has(id) || [...used].some((src) => p.blends[src]?.parts.some((q) => q.id === id) || p.combos[src]?.thread === id || p.combos[src]?.bead === id)).toBe(true);
  });

  it.each(FIXTURES)("%s: its listing (lists, the pull) has the colours' ids and none of the uses", (_, make) => {
    const h = patternHeader(make()), l = listingOf(h);
    expect(l).not.toHaveProperty("uses");
    expect(new Set(l.colourIds)).toEqual(headerColourIds(h));
    expect(JSON.stringify(l).length).toBeLessThan(4_000);
  });

  it("is small next to the document", () => {
    const p = parsePattern(fixtureJson("1.json"), ALL_SYMBOLS).pattern;
    expect(JSON.stringify(patternHeader(p)).length).toBeLessThan(20_000);
  });
});
