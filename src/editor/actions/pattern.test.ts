import { describe, expect, it } from "vitest";
import { testEditor } from "../../../tests/support/editorHarness";
import { createPattern } from "@/core/pattern/createPattern";
import { addEntry } from "@/core/pattern/keyEntries";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { newPattern, replaceDoc, setPatternSettings } from "./pattern";
import { parsePattern } from "@/core/formats/json/parse";
import { serializePattern } from "@/core/formats/json/serialize";

/* The pattern as a whole: a new one, one changed elsewhere, its settings, what it uses (SPEC §15.34, §15.63). */
describe("pattern actions", () => {
  it("New like this pattern: its key, colours, special stitches and settings come along; the dialog's choices apply", () => {
    const { ed } = testEditor();
    ed.doc.specialDefs = { "own:t": { id: "own:t", name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }] } };
    ed.doc.specialsOn = ["own:t"];
    ed.doc.strands = 3;
    const keyBefore = ed.doc.key.filter(Boolean).length;
    newPattern(ed, { name: "  ", w: 2000, h: 3, count: 16, keepKey: true, knots: false, back: false, partials: false });
    const p = ed.doc;
    expect([p.name, p.w, p.h, p.count, p.strands]).toEqual(["Untitled pattern", 1000, 5, 16, 3]);
    expect(p.key.filter(Boolean)).toHaveLength(keyBefore);
    expect(p.specialDefs?.["own:t"]?.name).toBe("Tick");
    expect(p.specialsOn).toEqual(["own:t"]);
    expect([p.noKnots, p.noBack, p.noPartials]).toEqual([true, true, true]);
    // a blank key: nothing of the old one; special stitches off
    newPattern(ed, { name: "Blank", w: 10, h: 10, count: 14, keepKey: false, specials: null });
    expect(ed.doc.key.filter(Boolean)).toHaveLength(0);
    expect(ed.doc.specialsOn).toBeUndefined();
  });

  it("changed in another window: the content replaced, undo starts afresh, the entry kept when it's still there", () => {
    const { ed } = testEditor();
    const k = ed.state.activeEntry;
    ed.commands.run("history.undo");
    const q = createPattern(10, 10, "From elsewhere");
    addEntry(q, { t: "thread", src: "dmc:321", n: 2, st: "full" }, ALL_SYMBOLS);
    replaceDoc(ed, q);
    expect(ed.doc.name).toBe("From elsewhere");
    expect(ed.state.activeEntry).toBe(k);
    expect(ed.history.canUndo).toBe(false);
    // its key without that entry: the first there is
    const r = createPattern(10, 10, "Other");
    replaceDoc(ed, r);
    expect(ed.state.activeEntry).toBe(0);
  });

  it("settings: a blank name is Untitled, brands without repeats, grid numbering and fabric as given", () => {
    const { ed } = testEditor();
    setPatternSettings(ed, { name: " ", count: 18, fabric: "#000000", brands: ["DMC", "Anchor", "DMC"], grid: { x0: 0, y0: 0, label: 5, fromCentre: true } });
    expect([ed.doc.name, ed.doc.count, ed.doc.fabric, ed.doc.brands, ed.doc.grid.fromCentre]).toEqual(["Untitled pattern", 18, "#000000", ["DMC", "Anchor"], true]);
  });

  it("a real fabric comes with its count and colour; changing either by hand drops it; it survives the file (SPEC §15.69)", () => {
    const { ed } = testEditor();
    const fabricRef = { id: "fabric:zweigart-3835/101", name: "Zweigart Lugana 25 ct · 101" };
    setPatternSettings(ed, { count: 12.5, fabric: "#F0EADA", base: "fabric", fabricRef });
    expect([ed.doc.count, ed.doc.fabricRef]).toEqual([12.5, fabricRef]);
    const file = parsePattern(JSON.parse(JSON.stringify(serializePattern(ed.doc))), ALL_SYMBOLS).pattern;
    expect(file.fabricRef).toEqual(fabricRef);
    setPatternSettings(ed, { fabric: "#f0eada" });
    expect(ed.doc.fabricRef).toEqual(fabricRef);
    setPatternSettings(ed, { count: 14 });
    expect(ed.doc.fabricRef).toBeUndefined();
    setPatternSettings(ed, { fabricRef });
    setPatternSettings(ed, { fabric: "#000000" });
    expect(ed.doc.fabricRef).toBeUndefined();
  });

  it("either a generic base or a real fabric (SPEC §15.69): a real one takes the usual thickness; letting it go keeps its count and colour; both survive the file", () => {
    const { ed } = testEditor();
    setPatternSettings(ed, { base: "wood", count: 16, thickness: 2.5 });
    const fabricRef = { id: "fabric:zweigart-3835/101", name: "Zweigart Lugana 25 ct · 101" };
    setPatternSettings(ed, { base: "fabric", count: 12.5, thickness: null, fabric: "#F0EADA", fabricRef });
    expect([ed.doc.base, ed.doc.count, ed.doc.thickness, ed.doc.fabric, ed.doc.fabricRef]).toEqual([undefined, 12.5, undefined, "#F0EADA", fabricRef]);
    const real = parsePattern(JSON.parse(JSON.stringify(serializePattern(ed.doc))), ALL_SYMBOLS).pattern;
    expect([real.base, real.count, real.thickness, real.fabricRef]).toEqual([undefined, 12.5, undefined, fabricRef]);
    setPatternSettings(ed, { fabricRef: null });
    expect([ed.doc.count, ed.doc.fabric, ed.doc.fabricRef]).toEqual([12.5, "#F0EADA", undefined]);
    setPatternSettings(ed, { base: "plastic", count: 7, thickness: 1.5 });
    const generic = parsePattern(JSON.parse(JSON.stringify(serializePattern(ed.doc))), ALL_SYMBOLS).pattern;
    expect([generic.base, generic.count, generic.thickness, generic.fabricRef]).toEqual(["plastic", 7, 1.5, undefined]);
  });

  it("partial stitches off and on; not off while the chart has some", () => {
    const t = testEditor();
    t.ed.commands.run("pattern.setPartials", false);
    expect(t.ed.doc.noPartials).toBe(true);
    t.ed.commands.run("pattern.setPartials", false);
    t.ed.commands.run("pattern.setPartials", true);
    expect(t.ed.doc.noPartials).toBeUndefined();
    t.ed.doc.layers.partials.set(0, [{ kind: "petite", corner: 0, k: t.ed.state.activeEntry }]);
    t.ed.commands.run("pattern.setPartials", false);
    expect(t.ed.doc.noPartials).toBeUndefined();
    expect(t.lastToast()).toBe("toasts.partialsUsed");
  });
});
