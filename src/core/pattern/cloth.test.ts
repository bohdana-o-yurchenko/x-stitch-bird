import { describe, expect, it } from "vitest";
import { exportOxs } from "../formats/oxs/exportOxs";
import { importOxs } from "../formats/oxs/importOxs";
import { parsePattern } from "../formats/json/parse";
import { FORMAT_VERSION, serializePattern, XBIRD_VERSION } from "../formats/json/serialize";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { createPattern, DEFAULT_FABRIC } from "./createPattern";
import { isClear, startClear } from "./cloth";

const read = (d: unknown) => parsePattern(JSON.parse(JSON.stringify(d)), ALL_SYMBOLS).pattern;
const REF = { id: "fabric:zweigart-3835/101", name: "Lugana" };

describe("a cloth without a colour of its own (findings G8)", () => {
  it("is only ever said by the design: nothing is guessed from its colour", () => {
    expect(isClear(createPattern(5, 5))).toBe(false);
    expect(isClear(startClear(createPattern(5, 5)))).toBe(true);
    // a colour of its own (a preset's, "Like this pattern") stays
    expect(isClear(startClear({ ...createPattern(5, 5), fabric: "#112233" }))).toBe(false);
  });

  it("an old file has its cream cloth", () => {
    const old = { app: "stitchwork", v: 4, id: "p1", name: "Old", w: 5, h: 5, count: 14, strands: 2, fabric: DEFAULT_FABRIC, pal: [], blends: {}, combos: {}, customs: {}, s: "", b: "", back: [] };
    const p = read(old);
    expect([isClear(p), p.fabric, "clearCloth" in serializePattern(p)]).toEqual([false, DEFAULT_FABRIC, false]);
  });

  it("is kept in the file beside the cream an older app shows; no format is raised for it", () => {
    const file = serializePattern(startClear(createPattern(5, 5)));
    expect(file).toMatchObject({ clearCloth: true, fabric: DEFAULT_FABRIC });
    expect(isClear(read(file))).toBe(true);
    expect([FORMAT_VERSION, XBIRD_VERSION]).toEqual([4, 1]);
  });

  it("no longer counts once an app that doesn't know it has given the cloth a colour or a real fabric", () => {
    const file = serializePattern(startClear(createPattern(5, 5)));
    for (const by of [{ fabric: "#EFE6D2" }, { fabricRef: REF }]) {
      const p = read({ ...file, ...by });
      expect(isClear(p)).toBe(false);
      // and it doesn't come back with the cream
      expect("clearCloth" in serializePattern({ ...p, fabric: DEFAULT_FABRIC, fabricRef: undefined })).toBe(false);
    }
    expect(isClear(read({ ...file, clearCloth: "yes" }))).toBe(false);
  });

  it(".oxs: cream for other apps, and kept in this app's own attribute", () => {
    const out = exportOxs(startClear(createPattern(5, 5)));
    expect(out).toContain('number="cloth" name="cloth" color="F7F4EC"');
    expect(isClear(importOxs(out, ALL_SYMBOLS).pattern)).toBe(true);
    // another app has given the cloth a colour
    expect(isClear(importOxs(out.replaceAll("F7F4EC", "EFE6D2"), ALL_SYMBOLS).pattern)).toBe(false);
    expect(isClear(importOxs(exportOxs(createPattern(5, 5)), ALL_SYMBOLS).pattern)).toBe(false);
  });

  it("another app's file keeps the colour it says; one that says none is transparent", () => {
    const file = (cloth: string) => `<?xml version="1.0"?><chart><properties chartheight="5" chartwidth="5" charttitle="x" stitchesperinch="14"/><palette>${cloth}</palette></chart>`;
    const said = importOxs(file('<palette_item index="0" number="cloth" name="cloth" color="F7F4EC"/>'), ALL_SYMBOLS).pattern;
    expect([isClear(said), said.fabric]).toEqual([false, "#F7F4EC"]);
    expect(isClear(importOxs(file(""), ALL_SYMBOLS).pattern)).toBe(true);
  });
});
