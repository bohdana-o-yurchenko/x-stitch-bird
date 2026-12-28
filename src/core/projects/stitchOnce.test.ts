import { describe, expect, it } from "vitest";
import { clothUnder, COLS, ROWS, SAMPLES, sewing, sewOrder, squaresOf } from "./stitchOnce";

type RGB = [number, number, number];
const CLOTH: RGB = [240, 235, 225], RED: RGB = [200, 30, 50], BLACK: RGB = [20, 20, 20], YELLOW: RGB = [240, 200, 20];

/** A picture as the reader takes it (RGBA, SAMPLES pixels to a square), its colour by the square. */
function picture(of: (x: number, y: number) => RGB): Uint8ClampedArray {
  const w = COLS * SAMPLES, h = ROWS * SAMPLES, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...of(Math.floor(x / SAMPLES), Math.floor(y / SAMPLES)), 255], (y * w + x) * 4);
  return data;
}
const block = (x: number, y: number, x0: number, y0: number, w: number, h: number) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
/** A big black block, a smaller red one, a few yellow crosses, on plain cloth. */
const motif = picture((x, y) => (block(x, y, 4, 4, 10, 10) ? BLACK : block(x, y, 16, 20, 6, 6) ? RED : block(x, y, 20, 6, 2, 1) ? YELLOW : CLOTH));

describe("a picture cut into squares", () => {
  const rows = squaresOf(motif)!;
  it("is 28 by 35, the cloth bare", () => {
    expect([rows.length, rows[0]!.length]).toEqual([35, 28]);
    expect([rows[0]![0], rows[34]![27]]).toEqual([".", "."]);
    expect(rows.join("").replace(/\./g, "")).toHaveLength(100 + 36 + 2);
  });
  it("threads go light first, the rarest last", () => {
    // red is lighter than black; yellow is the lightest but under 8 % of what is sewn
    expect([rows[22]![18], rows[6]![6], rows[6]![20]]).toEqual(["0", "1", "2"]);
  });
  it("five threads at most", () => {
    const many = squaresOf(picture((x, y) => (block(x, y, 2, 2, 24, 28) ? [(x % 6) * 40, (y % 5) * 50, 90] : CLOTH)))!;
    expect(new Set(many.join("").replace(/\./g, "")).size).toBe(5);
  });
  it("behind a patterned frame the cloth is what there is most of", () => {
    const framed = squaresOf(picture((x, y) => (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 ? ((x + y) % 2 ? BLACK : YELLOW) : block(x, y, 10, 10, 5, 5) ? RED : CLOTH)))!;
    expect(framed[20]![20]).toBe(".");
    expect(framed[12]![12]).not.toBe(".");
  });
  it("a photo without a plain colour is sewn whole", () => {
    const busy = squaresOf(picture((x, y) => [(x * 37 + y * 11) % 256, (x * 5 + y * 53) % 256, (x * 91 + y * 29) % 256]))!;
    expect(busy.join("")).not.toContain(".");
  });
  it("nothing but cloth: nothing to sew", () => expect(squaresOf(picture(() => CLOTH))).toBeNull());
});

describe("the order of the crosses", () => {
  const rows = ["1..0", "...0", "1..."];
  it("one thread after another, each from its lowest left square", () => {
    expect(sewOrder(["..0.", "1.0.", "1.0."])).toEqual([[2, 2], [2, 1], [2, 0], [0, 2], [0, 1]]);
  });
  it("a place not sewn yet shows the nearest bare cloth", () => {
    const under = clothUnder(rows);
    const [x, y] = under[0]!;
    expect(rows[y]![x]).toBe(".");
    expect(Math.abs(x - 0) + Math.abs(y - 0)).toBe(1);
    expect(clothUnder(["0"])[0]).toBeNull();
  });
});

describe("the pace of the sewing", () => {
  it("each day is one breath, a big day a longer one", () => {
    const at = sewing([100, 900]);
    expect(at(0)).toEqual({ share: 0, day: 1 });
    // half of the time is shared evenly, half by the crosses: the small day has 30 % of it
    expect(at(0.3)).toEqual({ share: 0.1, day: 2 });
    expect(at(0.29).day).toBe(1);
    expect(at(1)).toEqual({ share: 1, day: 2 });
  });
  it("no diary: one even pace", () => {
    expect([sewing([])(0.25), sewing([])(1)]).toEqual([{ share: 0.25, day: 0 }, { share: 1, day: 0 }]);
  });
  it("days without a count of crosses weigh the same", () => expect(sewing([0, 0])(0.5)).toEqual({ share: 0.5, day: 2 }));
});
