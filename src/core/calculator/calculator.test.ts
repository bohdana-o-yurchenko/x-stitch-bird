import { describe, expect, it } from "vitest";
import { parsePattern } from "../formats/json/parse";
import { serializePattern } from "../formats/json/serialize";
import { createPattern } from "../pattern/createPattern";
import { addEntry } from "../pattern/keyEntries";
import type { KeyEntry, Pattern } from "../pattern/types";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { fabricSizes } from "./fabric";
import { islandSums } from "./islands";
import { shoppingList } from "./shopping";
import { skeinsFor } from "./skeins";

/** A w×h chart; `entry` stitched in the cells `at` gives (all of them by default). */
function chart(w: number, h: number, entry: Omit<KeyEntry, "sym">, at: (x: number, y: number) => boolean = () => true, set: Partial<Pattern> = {}) {
  const p = Object.assign(createPattern(w, h), set);
  const k = addEntry(p, entry, ALL_SYMBOLS);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) p.layers.stitches[y * w + x] = k;
  return p;
}
const cross = (src = "dmc:310", n = 2): Omit<KeyEntry, "sym"> => ({ t: "thread", src, n, st: "full" });
const metres = (p: Pattern, id = "dmc:310") => shoppingList(p).threads.find((l) => l.item.id === id)!.metres;

describe("floss (SPEC §15.67)", () => {
  it("on 14 ct Aida with 2 strands a skein covers the usual 1,600–1,800 crosses", () => {
    const p = chart(100, 100, cross());
    const perSkein = 10_000 / (metres(p) / 8);
    expect(perSkein).toBeGreaterThan(1600);
    expect(perSkein).toBeLessThan(1800);
  });

  it("a wooden blank 3 mm thick takes far more than Aida at the same count; plastic canvas in between", () => {
    const aida = metres(chart(50, 50, cross())), plastic = metres(chart(50, 50, cross(), undefined, { base: "plastic" }));
    const wood = metres(chart(50, 50, cross(), undefined, { base: "wood" }));
    expect(wood / aida).toBeGreaterThan(1.8);
    expect(plastic).toBeGreaterThan(aida);
    expect(plastic).toBeLessThan(wood);
    // a thicker blank, more still
    expect(metres(chart(50, 50, cross(), undefined, { base: "wood", thickness: 4 }))).toBeGreaterThan(wood);
  });

  it("ease is added on top; tails are lost from every length", () => {
    const at = (set: Partial<Pattern>) => metres(chart(40, 40, cross(), undefined, set));
    expect(at({ ease: 10, tails: 0 }) / at({ ease: 0, tails: 0 })).toBeCloseTo(1.1, 6);
    expect(at({ ease: 0, tails: 30 }) / at({ ease: 0, tails: 15 })).toBeCloseTo(0.85 / 0.7, 6);
  });

  it("confetti: scattered crosses each pay a start and an end, a block pays the tails % once", () => {
    const block = metres(chart(40, 40, cross(), (x, y) => x < 10 && y < 10));
    // 100 crosses, 3 empty cells apart: too far to carry the thread
    const scattered = metres(chart(40, 40, cross(), (x, y) => x % 4 === 0 && y % 4 === 0));
    expect(scattered / block).toBeGreaterThan(5);
  });

  it("stitches close enough to carry the thread are one island", () => {
    const sums = (cells: number[]) => islandSums(cells, cells.map(() => 1), 10, new Int32Array(100));
    expect(sums([0, 2])).toEqual([2]); // one empty cell between
    expect(sums([0, 3])).toEqual([1, 1]); // two empty cells between
    expect(sums([0, 22])).toEqual([2]); // two cells down and to the right
    expect(sums([5, 5, 50])).toEqual([2, 1]); // two in one cell; one far below
    expect(sums([9, 10])).toEqual([1, 1]); // the end of one row and the start of the next are far apart
  });

  it("a blend's threads each get their strands' share; the stitches count toward each", () => {
    const p = createPattern(20, 20);
    p.blends["blend:a"] = { parts: [{ id: "dmc:310", n: 1 }, { id: "dmc:321", n: 1 }] };
    const k = addEntry(p, { t: "thread", src: "blend:a", n: null, st: "full" }, ALL_SYMBOLS);
    p.layers.stitches.fill(k);
    const one = metres(chart(20, 20, cross("dmc:310", 1)));
    const list = shoppingList(p);
    expect(list.threads.map((l) => [l.item.id, l.stitches])).toEqual([["dmc:310", 400], ["dmc:321", 400]]);
    for (const l of list.threads) expect(l.metres).toBeCloseTo(one, 6);
  });

  it("one thread's stitches add up over its entries: crosses, half crosses, backstitch lines", () => {
    const p = chart(10, 10, cross(), (x, y) => y === 0);
    const half = addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "half" }, ALL_SYMBOLS);
    const back = addEntry(p, { t: "back", src: "dmc:310", n: 1 }, ALL_SYMBOLS);
    p.layers.stitches[50] = half;
    p.layers.segments.push({ x1: 0, y1: 5, x2: 3, y2: 5, k: back }, { x1: 0, y1: 6, x2: 0, y2: 9, k: back });
    expect(shoppingList(p).threads.map((l) => l.stitches)).toEqual([13]);
  });

  it("skeins: whole ones, by the brand's skein (Madeira's is 10 m)", () => {
    expect([skeinsFor(9, { brand: "DMC" }), skeinsFor(9, { brand: "Madeira" }), skeinsFor(8, { brand: "DMC" }), skeinsFor(0.1, { brand: "My own" })]).toEqual([2, 1, 1, 1]);
  });
});

describe("beads (SPEC §15.67)", () => {
  it("the ease rounds up; packs where the brand sells them by count", () => {
    const p = Object.assign(createPattern(10, 10), { ease: 10 });
    const millHill = addEntry(p, { t: "bead", src: "bead:00557" }, ALL_SYMBOLS), preciosa = addEntry(p, { t: "bead", src: "preciosa:00050" }, ALL_SYMBOLS);
    p.layers.beads.fill(millHill, 0, 20);
    p.layers.beads.fill(preciosa, 90, 92);
    const bead = (id: string) => shoppingList(p).beads.find((l) => l.item.id === id)!;
    expect([bead("bead:00557").beads, bead("bead:00557").packs]).toEqual([22, 1]);
    expect([bead("preciosa:00050").beads, bead("preciosa:00050").packs]).toEqual([3, undefined]);
  });
});

describe("fabric (SPEC §15.67)", () => {
  it("fabric: the design plus the margins on each side; a blank: as it is, with its holes", () => {
    const p = createPattern(140, 100);
    expect(fabricSizes(p)).toEqual({ design: { w: 25.4, h: expect.closeTo(18.14, 2) }, cut: { w: 35.4, h: expect.closeTo(28.14, 2) }, holes: { w: 141, h: 101 } });
    p.margin = 8;
    expect(fabricSizes(p).cut.w).toBeCloseTo(41.4, 6);
    p.base = "wood";
    expect(fabricSizes(p).cut).toEqual(fabricSizes(p).design);
  });

  it("the base and the calculator's numbers are kept in the file; nonsense is dropped", () => {
    const p = Object.assign(createPattern(10, 10), { base: "wood", thickness: 4, margin: 3, ease: 20, tails: 25 } as Partial<Pattern>);
    const back = parsePattern(serializePattern(p), ALL_SYMBOLS).pattern;
    expect([back.base, back.thickness, back.margin, back.ease, back.tails]).toEqual(["wood", 4, 3, 20, 25]);
    const odd = parsePattern({ ...serializePattern(p), base: "glass", ease: -5, tails: "lots", thickness: 99 }, ALL_SYMBOLS).pattern;
    expect([odd.base, odd.thickness, odd.ease, odd.tails]).toEqual([undefined, undefined, undefined, undefined]);
  });
});
