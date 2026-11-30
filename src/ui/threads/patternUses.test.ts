import { describe, expect, it } from "vitest";
import { serializePattern } from "@/core/formats/json/serialize";
import { parsePattern } from "@/core/formats/json/parse";
import { createPattern } from "@/core/pattern/createPattern";
import { addEntry } from "@/core/pattern/keyEntries";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { testEditor } from "../../../tests/support/editorHarness";
import { newPattern } from "@/editor/actions/pattern";
import { BUILT_IN_PRESETS as USES_PRESETS, sameUses } from "@/core/presets/presets";
import { locksOf, usesOf } from "./PatternUsesForm";

describe("what a pattern uses (SPEC §15.63)", () => {
  it("the presets: Simple is cross & backstitch, DMC only, no beads, nothing extra; Everything has it all", () => {
    expect(USES_PRESETS.simple).toMatchObject({ back: true, knots: false, partials: false, specials: false, materials: { brands: ["DMC"], onlyBrand: true, noBeads: true } });
    expect(USES_PRESETS.everything).toMatchObject({ knots: true, partials: true, specials: true });
    expect(sameUses(USES_PRESETS.simple, { ...USES_PRESETS.simple, materials: { ...USES_PRESETS.simple.materials, beadBrands: ["Preciosa"] } })).toBe(true);
    expect(sameUses(USES_PRESETS.simple, { ...USES_PRESETS.simple, knots: true })).toBe(false);
  });

  it("a new pattern made Simple has no knots, partials, beads or special stitches; the file keeps it", () => {
    const { ed } = testEditor();
    newPattern(ed, { name: "S", w: 10, h: 10, count: 14, keepKey: false, materials: USES_PRESETS.simple.materials, knots: false, partials: false, specials: null });
    const p = ed.doc;
    expect(usesOf(p)).toMatchObject({ knots: false, partials: false, specials: false, materials: { brands: ["DMC"], onlyBrand: true, noBeads: true } });
    const back = parsePattern(JSON.parse(JSON.stringify(serializePattern(p))), ALL_SYMBOLS).pattern;
    expect(usesOf(back)).toEqual(usesOf(p));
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

  it("French knots off and on in the side panel; not off while the chart has some", () => {
    const t = testEditor();
    t.ed.commands.run("pattern.setKnots", false);
    expect(t.ed.doc.noKnots).toBe(true);
    t.ed.commands.run("pattern.setKnots", true);
    expect(t.ed.doc.noKnots).toBeUndefined();
    const k = t.entry({ t: "knot", src: "dmc:310", n: 2 });
    t.ed.doc.layers.knots.push({ x: 1, y: 1, k });
    t.ed.commands.run("pattern.setKnots", false);
    expect(t.ed.doc.noKnots).toBeUndefined();
    expect(t.lastToast()).toBe("toasts.knotsUsed");
  });

  it("backstitch off and on (a pattern of crosses only); not off while the chart has some; the file keeps it", () => {
    const t = testEditor();
    t.ed.commands.run("pattern.setBack", false);
    expect(t.ed.doc.noBack).toBe(true);
    expect(usesOf(t.ed.doc).back).toBe(false);
    const again = parsePattern(JSON.parse(JSON.stringify(serializePattern(t.ed.doc))), ALL_SYMBOLS).pattern;
    expect(again.noBack).toBe(true);
    t.ed.commands.run("pattern.setBack", true);
    expect(t.ed.doc.noBack).toBeUndefined();
    const k = t.entry({ t: "back", src: "dmc:310", n: 1 });
    t.ed.doc.layers.segments.push({ x1: 0, y1: 0, x2: 1, y2: 0, k });
    expect(locksOf(t.ed.doc).back).toBe(true);
    t.ed.commands.run("pattern.setBack", false);
    expect(t.ed.doc.noBack).toBeUndefined();
    expect(t.lastToast()).toBe("toasts.backUsed");
  });
});
