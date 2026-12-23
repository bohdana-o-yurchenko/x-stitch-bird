import { describe, expect, it } from "vitest";
import { clampSize, fits, sameLine } from "./draw";

const line = { x1: 0, y1: 0, x2: 2, y2: 1.5 };

describe("drawing a special stitch (SPEC §15.58)", () => {
  it("a stitch is the same from either end", () => {
    expect(sameLine(line, { ...line })).toBe(true);
    expect(sameLine(line, { x1: 2, y1: 1.5, x2: 0, y2: 0 })).toBe(true);
    expect(sameLine(line, { x1: 0, y1: 1.5, x2: 2, y2: 0 })).toBe(false);
    expect(sameLine(line, { ...line, x2: 1 })).toBe(false);
  });

  it("a size typed is held to 1–12 whole cells", () => {
    expect([1, 7, 12].map(clampSize)).toEqual([1, 7, 12]);
    expect([0, -3, 99, 2.5, 2.4].map(clampSize)).toEqual([1, 1, 12, 3, 2]);
    expect([NaN, Infinity].map(clampSize)).toEqual([1, 1]);
  });

  it("a stitch fits when both ends are inside the block", () => {
    expect(fits(line, 2, 2)).toBe(true);
    expect(fits(line, 1, 2)).toBe(false);
    expect(fits(line, 2, 1)).toBe(false);
    expect(fits({ x1: 3, y1: 0, x2: 0, y2: 0 }, 2, 2)).toBe(false);
  });
});
