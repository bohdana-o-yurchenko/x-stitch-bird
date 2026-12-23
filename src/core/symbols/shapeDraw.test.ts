import { describe, expect, it } from "vitest";
import { CUSTOM_GRID } from "./customSymbol";
import { allowed, shapeFrom, straight } from "./shapeDraw";

describe("drawing a chart symbol (SPEC §2.5)", () => {
  it("lines are solid or cut, an arrow only solid", () => {
    expect(allowed("arrow")).toEqual(["fill"]);
    expect(allowed("line1")).toEqual(["fill", "cut"]);
    expect(allowed("line2")).toEqual(["fill", "cut"]);
    for (const s of ["circle", "rect", "triangle", "star"] as const) expect(allowed(s)).toEqual(["fill", "outline", "cut"]);
  });

  it("a line goes the closest of horizontal, vertical and diagonal", () => {
    expect(straight({ x: 2, y: 2 }, { x: 8, y: 4 })).toEqual({ x: 8, y: 2 });
    expect(straight({ x: 2, y: 2 }, { x: 4, y: 8 })).toEqual({ x: 2, y: 8 });
    expect(straight({ x: 2, y: 2 }, { x: 7, y: 6 })).toEqual({ x: 7, y: 7 });
    expect(straight({ x: 6, y: 6 }, { x: 1, y: 2 })).toEqual({ x: 1, y: 1 });
  });

  it("a diagonal stays on the grid", () => {
    expect(straight({ x: CUSTOM_GRID - 2, y: 0 }, { x: CUSTOM_GRID, y: 3 })).toEqual({ x: CUSTOM_GRID, y: 2 });
    expect(straight({ x: 5, y: 2 }, { x: 2, y: 0 })).toEqual({ x: 3, y: 0 });
  });

  it("a drag makes a box, whichever corner it starts from", () => {
    const a = { x: 8, y: 9 }, b = { x: 2, y: 3 };
    expect(shapeFrom("rect", "outline", "u", a, b)).toEqual({ kind: "rect", paint: "outline", x1: 2, y1: 3, x2: 8, y2: 9 });
    expect(shapeFrom("triangle", "cut", "l", a, b)).toEqual({ kind: "triangle", paint: "cut", dir: "l", x1: 2, y1: 3, x2: 8, y2: 9 });
  });

  it("a line keeps its width and is solid unless cut; an arrow keeps its direction", () => {
    const a = { x: 2, y: 2 }, b = { x: 8, y: 3 };
    expect(shapeFrom("line1", "outline", "u", a, b)).toEqual({ kind: "line", paint: "fill", width: 1, x1: 2, y1: 2, x2: 8, y2: 2 });
    expect(shapeFrom("line2", "cut", "u", a, b)).toEqual({ kind: "line", paint: "cut", width: 2, x1: 2, y1: 2, x2: 8, y2: 2 });
    expect(shapeFrom("arrow", "cut", "u", b, a)).toEqual({ kind: "arrow", paint: "fill", x1: 8, y1: 3, x2: 2, y2: 2 });
  });
});
