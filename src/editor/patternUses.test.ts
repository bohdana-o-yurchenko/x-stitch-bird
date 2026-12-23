import { describe, expect, it } from "vitest";
import { serializePattern } from "@/core/formats/json/serialize";
import { parsePattern } from "@/core/formats/json/parse";
import { locksOf, usesOf } from "@/core/pattern/uses";
import { BUILT_IN_PRESETS as USES_PRESETS } from "@/core/presets/presets";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { testEditor } from "../../tests/support/editorHarness";
import { newPattern } from "./actions/pattern";

describe("what a pattern uses, in the editor (SPEC §15.63)", () => {
  it("a new pattern made Simple has no knots, partials, beads or special stitches; the file keeps it", () => {
    const { ed } = testEditor();
    newPattern(ed, { name: "S", w: 10, h: 10, count: 14, keepKey: false, materials: USES_PRESETS.simple.materials, knots: false, partials: false, specials: null });
    const p = ed.doc;
    expect(usesOf(p)).toMatchObject({ knots: false, partials: false, specials: false, materials: { brands: ["DMC"], onlyBrand: true, noBeads: true } });
    const back = parsePattern(JSON.parse(JSON.stringify(serializePattern(p))), ALL_SYMBOLS).pattern;
    expect(usesOf(back)).toEqual(usesOf(p));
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
