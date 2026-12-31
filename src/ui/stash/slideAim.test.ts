import { describe, expect, it } from "vitest";
import { aimAt, COLUMN, lineStart, slideBox, slideWidth, type Aim, type SlideBox } from "./slideAim";

const VIEW = { width: 1440, height: 1000 };
/** A button of 118 × 36 with its middle at 1000, 500. */
const at = (middle = 500, x = 1000) => slideBox({ left: x - 59, top: middle - 18, width: 118, height: 36 }, 3, VIEW);
const all = (_: string, c: number) => [5, 7, 7][c]!;
const aim = (x: number, y: number, was: Aim | null = null, box: SlideBox = at(), depth: typeof all = all) => aimAt(x, y, box, was, 3, depth);

describe("where a held amount is slid to", () => {
  it("the second column stands over the button; at the window's edge all of them stay inside", () => {
    const box = at();
    expect(box.left + 32 + 1.5 * COLUMN).toBe(1000);
    expect(at(500, 1430).left + slideWidth(3)).toBe(1432);
    expect(at(500, 20).left).toBe(8);
    expect(slideBox({ left: 941, top: 482, width: 118, height: 36 }, 1, VIEW).left + 32 + 0.5 * COLUMN).toBe(1000);
  });
  it("up is more, down less, within 20 px of the middle nothing", () => {
    expect([aim(1000, 481), aim(1000, 519)]).toEqual([null, null]);
    expect(aim(1000, 479)).toMatchObject({ side: "up", column: 1, at: 0, off: false });
    expect(aim(1000, 521)).toMatchObject({ side: "down", column: 1, at: 0 });
  });
  it("in the line sideways chooses the column; farther is how many", () => {
    expect([932, 1000, 1068].map((x) => aim(x, 450)!.column)).toEqual([0, 1, 2]);
    // the line ends 72 px from the middle, then a step each 30 px
    expect([429, 427, 399, 397, 0].map((y) => aim(1000, y)!.at)).toEqual([0, 1, 1, 2, 6]);
  });
  it("past the first step the column holds; back in it another can be chosen", () => {
    const metres = aim(1000, 380);
    expect(aim(1040, 380, metres)).toMatchObject({ column: 1, off: false });
    expect(aim(1068, 450, metres)!.column).toBe(2);
    // the other side is a new choice
    expect(aim(1068, 600, metres)!.column).toBe(2);
  });
  it("44 px off the column, or off the line in the first step, is a change of mind; back is a choice again", () => {
    const box = at(), metres = aim(1000, 380), left = box.left + 32 + COLUMN, right = left + COLUMN;
    expect([left - 43, left - 45, right + 43, right + 45].map((x) => aim(x, 380, metres)!.off)).toEqual([false, true, false, true]);
    expect(aim(1000, 380, aim(left - 45, 380, metres))).toMatchObject({ column: 1, off: false, at: 2 });
    expect([box.left - 39, box.left - 41].map((x) => aim(x, 450)!.off)).toEqual([false, true]);
    // near the window's right edge less than 44 px is enough
    const close = at(500, 1320), halves = aim(1388, 380, null, close)!;
    expect([1430, 1439].map((x) => aim(x, 380, halves, close)!.off)).toEqual([false, true]);
  });
  it("near the window's edge the steps get lower, down to 22 px, then fewer: nothing goes outside", () => {
    expect(aim(1000, 0)).toMatchObject({ rows: 7, high: 30 });
    expect(aim(1000, 0, null, at(240))).toMatchObject({ rows: 7, high: 26 });
    expect(aim(1000, 0, null, at(200))).toMatchObject({ rows: 6, high: 22, at: 5 });
    expect(aim(1000, 0, null, at(80))).toMatchObject({ rows: 1, at: 0 });
    for (const y of [30, 60, 90, 120, 160, 200, 240, 300]) for (const side of ["up", "down"] as const) {
      const box = at(side === "up" ? y : 1000 - y), a = aim(1000, side === "up" ? 0 : 1000, null, box)!;
      expect(lineStart(box, side) + 48 + (a.rows > 1 ? (a.rows - 1) * a.high + 4 : 0), `${side} ${y}`).toBeLessThanOrEqual(y - 4);
    }
  });
  it("down shows only what there is", () => {
    const three = (side: string, c: number) => (side === "up" ? all(side, c) : [0, 3, 3][c]!);
    expect(aim(1000, 900, null, at(), three)).toMatchObject({ rows: 3, at: 2 });
    expect(aim(932, 900, null, at(), three)).toMatchObject({ column: 0, rows: 1, at: 0 });
  });
});
