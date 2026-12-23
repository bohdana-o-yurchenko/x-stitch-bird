import { describe, expect, it } from "vitest";
import { serializePattern } from "../formats/json/serialize";
import { parsePattern } from "../formats/json/parse";
import { BUILT_IN_PRESETS as USES_PRESETS, sameUses } from "../presets/presets";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { createPattern } from "./createPattern";
import { addEntry } from "./keyEntries";
import { locksOf, usesOf } from "./uses";

describe("what a pattern uses (SPEC §15.63)", () => {
  it("the presets: Simple is cross & backstitch, DMC only, no beads, nothing extra; Everything has it all", () => {
    expect(USES_PRESETS.simple).toMatchObject({ back: true, knots: false, partials: false, specials: false, materials: { brands: ["DMC"], onlyBrand: true, noBeads: true } });
    expect(USES_PRESETS.everything).toMatchObject({ knots: true, partials: true, specials: true });
    expect(sameUses(USES_PRESETS.simple, { ...USES_PRESETS.simple, materials: { ...USES_PRESETS.simple.materials, beadBrands: ["Preciosa"] } })).toBe(true);
    expect(sameUses(USES_PRESETS.simple, { ...USES_PRESETS.simple, knots: true })).toBe(false);
  });

  it("an older file (none of these settings) uses everything it did", () => {
    const back = parsePattern(serializePattern(createPattern(5, 5)), ALL_SYMBOLS).pattern;
    expect(usesOf(back)).toMatchObject({ back: true, knots: true, partials: true, specials: false });
  });

  it("what the pattern has stays on: knots, partial stitches, beads, special stitches, the brands its key uses", () => {
    const p = createPattern(6, 6);
    const knot = addEntry(p, { t: "knot", src: "dmc:310", n: 2 }, ALL_SYMBOLS);
    p.layers.knots.push({ x: 1, y: 1, k: knot });
    expect(locksOf(p)).toMatchObject({ knots: true, partials: false, beads: false, specials: false });
    expect([...locksOf(p).threads]).toEqual(["DMC"]);
  });
});
