import { describe, expect, it } from "vitest";
import type { Quad } from "../underlay/underlay";
import { fitIn, isConvex, toPhoto, toScreen } from "./quad";

const square: Quad = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];

describe("corners marked on a photo", () => {
  it("are in order when the turn is the same way at each, either way round", () => {
    expect(isConvex(square)).toBe(true);
    expect(isConvex([...square].reverse() as Quad)).toBe(true);
  });

  it("aren't when two are swapped, one is pulled inside, or three lie on a line", () => {
    const [a, b, c, d] = square;
    expect(isConvex([b, a, c, d])).toBe(false);
    expect(isConvex([{ x: 8, y: 8 }, b, c, d])).toBe(false);
    expect(isConvex([a, { x: 5, y: 5 }, c, d])).toBe(false);
  });
});

describe("the photo fitted into the area", () => {
  it("as large as the margin allows, centred, and back again", () => {
    const fit = fitIn({ w: 456, h: 456 }, { w: 40, h: 20 }, 28);
    expect(fit).toEqual({ k: 10, ox: 28, oy: 128 });
    expect(toScreen(fit, { x: 40, y: 20 })).toEqual({ x: 428, y: 328 });
    expect(toPhoto(fit, 428, 328)).toEqual({ x: 40, y: 20 });
  });

  it("at its own size before the area is measured, and nowhere without a photo", () => {
    expect(fitIn({ w: 0, h: 0 }, { w: 40, h: 20 }, 28)).toEqual({ k: 1, ox: -20, oy: -10 });
    expect(fitIn({ w: 456, h: 456 }, null, 28)).toEqual({ k: 1, ox: 0, oy: 0 });
  });
});
