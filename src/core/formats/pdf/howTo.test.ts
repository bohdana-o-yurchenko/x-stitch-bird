import { describe, expect, it } from "vitest";
import { translateEn } from "../../../../tests/support/fixtures";
import { createPattern } from "../../pattern/createPattern";
import { addEntry } from "../../pattern/keyEntries";
import { ALL_SYMBOLS } from "../../symbols/symbols";
import { placeSpecialAt, specialDef } from "../../specials/specials";
import { howToItems, howToRows, pointLabels, stepsOf, type HowToItem } from "./howTo";
import { normalizePrint, PLAIN_PRINT, PRESETS } from "./printOptions";

describe("the How to stitch page (SPEC §15.58)", () => {
  it("shows each kind of stitch the chart has, in order — special stitches by name, one's own as named", () => {
    const p = createPattern(10, 10);
    const cross = addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "full" }, ALL_SYMBOLS);
    const back = addEntry(p, { t: "back", src: "dmc:310", n: 1 }, ALL_SYMBOLS);
    p.specialDefs = { "own:t": { id: "own:t", name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }] } };
    const smyrna = addEntry(p, { t: "special", src: "dmc:321", n: 2, special: "smyrna2" }, ALL_SYMBOLS);
    const own = addEntry(p, { t: "special", src: "dmc:321", n: 2, special: "own:t" }, ALL_SYMBOLS);
    // an entry in the key but not on the chart isn't shown
    addEntry(p, { t: "knot", src: "dmc:310", n: 2 }, ALL_SYMBOLS);
    p.layers.stitches[0] = cross;
    p.layers.partials.set(3, [{ kind: "petite", corner: 0, k: cross }]);
    p.layers.segments.push({ x1: 0, y1: 0, x2: 1, y2: 0, k: back });
    p.layers.specials.push(placeSpecialAt(specialDef(p, "smyrna2")!, 2, 2, smyrna), placeSpecialAt(specialDef(p, "own:t")!, 5, 5, own));
    const items = howToItems(p, translateEn);
    expect(items.map((i) => i.title)).toEqual(["Cross stitch", "Petite stitch", "Backstitch", "Smyrna cross over 4 cells", "Tick"]);
    expect(items[3]!.note).toBe("4 stitches, sewn in the order of the numbers.");
  });

  it("numbers each stitch: odd where the needle comes up, even where it goes down; a shared hole shows both", () => {
    // backstitch: up one step ahead, down at the end of the last
    expect(pointLabels([{ x1: 1, y1: 1, x2: 0, y2: 1 }, { x1: 2, y1: 1, x2: 1, y2: 1 }])).toEqual([
      { x: 1, y: 1, text: "1, 4", up: true }, { x: 0, y: 1, text: "2", up: false }, { x: 2, y: 1, text: "3", up: true },
    ]);
    // many meeting in one hole: the first and the last
    const eye = specialDef({}, "algerianEye")!;
    expect(pointLabels(eye.lines).find((l) => l.x === 1 && l.y === 1)).toMatchObject({ text: "2 … 16", up: false });
  });

  it("draws each in steps (SPEC §15.66): a stitch each up to five, else five even stages; a cross two, a half cross one", () => {
    expect(stepsOf(1)).toEqual([1]);
    expect(stepsOf(4)).toEqual([1, 2, 3, 4]);
    expect(stepsOf(8)).toEqual([2, 3, 5, 6, 8]);
    expect(stepsOf(16)).toEqual([3, 6, 10, 13, 16]);
    expect(stepsOf(0)).toEqual([0]);
    const p = createPattern(10, 10);
    const cross = addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "full" }, ALL_SYMBOLS);
    const half = addEntry(p, { t: "thread", src: "dmc:321", n: 2, st: "half" }, ALL_SYMBOLS);
    const eye = addEntry(p, { t: "special", src: "dmc:321", n: 2, special: "algerianEye" }, ALL_SYMBOLS);
    p.layers.stitches[0] = cross;
    p.layers.stitches[1] = half;
    p.layers.specials.push(placeSpecialAt(specialDef(p, "algerianEye")!, 2, 2, eye));
    expect(howToItems(p, translateEn).map((i) => i.steps)).toEqual([[1, 2], [1], [2, 3, 5, 6, 8]]);
  });

  it("a step's numbers are its own stitches', numbered as in the whole", () => {
    const lines = [{ x1: 0, y1: 1, x2: 1, y2: 0 }, { x1: 1, y1: 1, x2: 0, y2: 0 }];
    expect(pointLabels(lines, 1, 2)).toEqual([{ x: 1, y: 1, text: "3", up: true }, { x: 0, y: 0, text: "4", up: false }]);
  });

  it("lays them out in rows of five columns, in order, each as wide as its steps", () => {
    const it = (id: string, n: number) => ({ id, steps: Array.from({ length: n }, (_, i) => i + 1) }) as HowToItem;
    const rows = howToRows([it("cross", 2), it("half", 1), it("back", 3), it("eye", 5), it("knot", 1)]);
    expect(rows.map((r) => r.map((x) => x.id))).toEqual([["cross", "half"], ["back"], ["eye"], ["knot"]]);
  });

  it("is in the PDF unless turned off; settings saved before it existed have it on", () => {
    expect(PRESETS.full.howTo).toBe(true);
    expect(PLAIN_PRINT.howTo).toBe(false);
    expect(normalizePrint({ charts: [], cover: true }).howTo).toBe(true);
    expect(normalizePrint({ charts: [], howTo: false }).howTo).toBe(false);
  });
});
