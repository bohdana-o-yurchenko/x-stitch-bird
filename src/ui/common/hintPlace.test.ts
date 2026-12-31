import { describe, expect, it } from "vitest";
import { hintPlace } from "./hintPlace";

const win = { w: 1000, h: 600 };
const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, bottom: top + height });

describe("where a hint stands (redesign 4b, B1)", () => {
  it("6 px under its element, in its middle; over it near the window's bottom", () => {
    expect(hintPlace(box(100, 50, 34, 34), 80, 24, win)).toEqual({ left: 77, top: 90 });
    expect(hintPlace(box(100, 560, 34, 34), 80, 24, win)).toEqual({ left: 77, top: 530 });
  });
  it("an element as tall as the window: by the pointer, over it at the bottom", () => {
    expect(hintPlace(box(640, 0, 8, 600), 200, 24, win, { x: 644, y: 300 })).toEqual({ left: 544, top: 318 });
    expect(hintPlace(box(640, 0, 8, 600), 200, 24, win, { x: 644, y: 590 })).toEqual({ left: 544, top: 560 });
  });
  it("never out of the window, wherever its element and the pointer are", () => {
    for (const a of [box(-20, -20, 10, 10), box(990, 590, 30, 30), box(0, 0, 1000, 600), box(640, 40, 8, 560)])
      for (const p of [null, { x: 0, y: 0 }, { x: 999, y: 599 }]) {
        const at = hintPlace(a, 200, 40, win, p);
        expect(at.left).toBeGreaterThanOrEqual(8);
        expect(at.top).toBeGreaterThanOrEqual(8);
        expect(at.left + 200).toBeLessThanOrEqual(992);
        expect(at.top + 40).toBeLessThanOrEqual(592);
      }
  });
});
