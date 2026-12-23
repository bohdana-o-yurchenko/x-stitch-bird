import { describe, expect, it } from "vitest";
import { place } from "./windowPlace";

const screen = { w: 1000, h: 700 };

describe("a floating window on the screen", () => {
  it("stays where it is when it fits", () => expect(place({ x: 100, y: 80, w: 400, h: 300 }, screen)).toEqual({ x: 100, y: 80, w: 400, h: 300 }));
  it("is neither smaller than it can be nor bigger than the screen", () => {
    expect(place({ x: 0, y: 0, w: 10, h: 10 }, screen)).toMatchObject({ w: 240, h: 170 });
    expect(place({ x: 0, y: 0, w: 5000, h: 5000 }, screen)).toMatchObject({ w: 992, h: 692 });
  });
  it("keeps a part of its head within reach on every side", () => {
    expect(place({ x: -5000, y: -50, w: 400, h: 300 }, screen)).toMatchObject({ x: -320, y: 0 });
    expect(place({ x: 5000, y: 5000, w: 400, h: 300 }, screen)).toMatchObject({ x: 920, y: 664 });
  });
});
