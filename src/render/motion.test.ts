import { describe, expect, it } from "vitest";
import { glideAt, ringAt } from "./motion";

describe("the view glides, the chart doesn't", () => {
  const from = { zoom: 10, offX: 0, offY: 0 };

  it("starts where it was and ends exactly where it goes", () => {
    const to = { zoom: 20, offX: -100, offY: -60 };
    expect(glideAt(from, to, 0)).toEqual(from);
    expect(glideAt(from, to, 1)).toEqual(to);
  });

  it("a zoom about a point keeps that point still all the way", () => {
    // the point at canvas 100, 60 stays on the same cell while the zoom doubles
    const to = { zoom: 20, offX: -100, offY: -60 };
    for (const p of [0.2, 0.5, 0.9]) {
      const v = glideAt(from, to, p);
      expect((100 - v.offX) / v.zoom).toBeCloseTo(10);
      expect((60 - v.offY) / v.zoom).toBeCloseTo(6);
    }
  });
});

describe("the ring that closes in on the cell one is taken to", () => {
  it("comes from far around, closes to the cell and is gone", () => {
    const early = ringAt(40, 280)!, late = ringAt(240, 280)!;
    expect(early.gap).toBeGreaterThan(late.gap);
    expect(late.gap).toBeGreaterThan(0);
    expect(early.alpha).toBeGreaterThan(0);
    expect(ringAt(280, 280)).toBeNull();
  });

  it("reduced motion (no time to close): no ring", () => {
    expect(ringAt(40, 1)).toBeNull();
  });
});
