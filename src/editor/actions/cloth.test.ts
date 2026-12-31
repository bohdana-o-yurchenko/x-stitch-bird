import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usesOf } from "@/core/pattern/uses";
import { isClear } from "@/core/pattern/cloth";
import { createPattern, DEFAULT_FABRIC } from "@/core/pattern/createPattern";
import { serializePattern } from "@/core/formats/json/serialize";
import { parsePattern } from "@/core/formats/json/parse";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { testEditor } from "../../../tests/support/editorHarness";
import { emptyPattern, loadPattern, newPattern, startDesign } from "./pattern";
import { createFromImage } from "./importExport";

let t: ReturnType<typeof testEditor>;
beforeEach(() => {
  vi.useFakeTimers();
  t = testEditor(6, 4);
});
afterEach(() => vi.useRealTimers());
const NEW = { name: "New", w: 10, h: 10, count: 14, keepKey: false };
const clear = () => isClear(t.ed.doc);
const set = (o: object) => t.ed.commands.run("pattern.setFabric", o);

describe("a new design's cloth is transparent (findings G8)", () => {
  it("whatever it begins from: nothing, the start design, a preset, this pattern, a photo", () => {
    expect([isClear(emptyPattern()), isClear(startDesign(t.ed))]).toEqual([true, true]);
    newPattern(t.ed, NEW);
    expect([clear(), t.ed.doc.fabric]).toEqual([true, DEFAULT_FABRIC]);
    // like one made before, whose cloth is its own cream
    loadPattern(t.ed, createPattern(5, 5));
    newPattern(t.ed, { ...NEW, keepKey: true, fabric: usesOf(t.ed.doc).fabric.colour });
    expect(clear()).toBe(true);
    createFromImage(t.ed, { w: 2, h: 1, cells: ["dmc:321", "dmc:321"] } as unknown as Parameters<typeof createFromImage>[1], {} as HTMLImageElement, false);
    expect(clear()).toBe(true);
  });

  it("a colour chosen before stays: a preset's, or this pattern's", () => {
    newPattern(t.ed, { ...NEW, fabric: "#EFE6D2" });
    expect([clear(), t.ed.doc.fabric]).toEqual([false, "#EFE6D2"]);
  });

  it("one that is opened is as it was", () => {
    loadPattern(t.ed, parsePattern(serializePattern(createPattern(5, 5)), ALL_SYMBOLS).pattern);
    expect(clear()).toBe(false);
  });

  it("the tick there and back: off it is cream, on again transparent, whatever colour it had", async () => {
    newPattern(t.ed, NEW);
    await set({ clearCloth: false });
    expect([clear(), t.ed.doc.fabric]).toEqual([false, DEFAULT_FABRIC]);
    await set({ fabric: "#EFE6D2" });
    await set({ clearCloth: true });
    expect([clear(), t.ed.doc.fabric]).toEqual([true, DEFAULT_FABRIC]);
  });

  it("a colour by hand or a real fabric turns it off for good; the count, the base and the same colour don't", async () => {
    newPattern(t.ed, NEW);
    await set({ count: 18 });
    await set({ base: "plastic", count: 14, fabric: DEFAULT_FABRIC });
    expect(clear()).toBe(true);
    await set({ fabric: "#EFE6D2" });
    await set({ fabric: DEFAULT_FABRIC });
    expect(clear()).toBe(false);
    await set({ clearCloth: true });
    await set({ base: "fabric", count: 14, fabricRef: { id: "fabric:x", name: "X" } });
    await set({ fabricRef: null });
    expect(clear()).toBe(false);
  });

  it("undo of a stitch leaves the tick as it was set", async () => {
    newPattern(t.ed, { ...NEW, keepKey: true });
    t.ed.setActiveEntry(1);
    t.drag([0, 0], [1, 0]);
    await set({ clearCloth: false });
    t.ed.history.undo();
    expect(clear()).toBe(false);
  });
});
