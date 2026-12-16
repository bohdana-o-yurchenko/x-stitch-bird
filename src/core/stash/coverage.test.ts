import { describe, expect, it } from "vitest";
import { meterParts, supplyDot } from "./coverage";

describe("how the stash covers a colour", () => {
  it("the meter: in hand first, then on its way, the rest missing; beyond the need: spare", () => {
    expect(meterParts({ have: 3, coming: 16, need: 33 })).toEqual({ have: 3, coming: 16, missing: 14, spare: 0 });
    expect(meterParts({ have: 40, coming: 8, need: 33 })).toEqual({ have: 33, coming: 0, missing: 0, spare: 7 });
  });
  it("the dot", () => {
    expect(supplyDot({ have: 8, coming: 0, need: 8 })).toBe("ok");
    expect(supplyDot({ have: 2, coming: 8, need: 8 })).toBe("way");
    expect(supplyDot({ have: 2, coming: 2, need: 8 })).toBe("miss");
    expect(supplyDot({ have: 2, coming: 0, need: 0 })).toBe("free");
    expect(supplyDot({ have: 0, coming: 8, need: 0 })).toBeNull();
  });
});
